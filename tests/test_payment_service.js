// Test Suite: services/paymentService.js with Real SQLite Engine
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { runMigrations } from '../db/migrations.js';
import * as itemRepo from '../db/itemRepository.js';
import * as paymentService from '../services/paymentService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SQLiteBridgeDB {
  constructor() {
    this.py = spawn('python', [path.join(__dirname, 'sqlite_bridge.py')]);
    this.pending = [];
    this.buffer = '';

    this.py.stdout.on('data', (chunk) => {
      this.buffer += chunk.toString();
      let lines = this.buffer.split('\n');
      this.buffer = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        const cb = this.pending.shift();
        if (cb) cb(JSON.parse(line));
      }
    });

    this.py.stderr.on('data', (err) => {
      console.error('Python Bridge Error:', err.toString());
    });
  }

  send(msg) {
    return new Promise((resolve, reject) => {
      this.pending.push((res) => {
        if (res.success) resolve(res.data !== undefined ? res.data : res);
        else reject(new Error(res.error));
      });
      this.py.stdin.write(JSON.stringify(msg) + '\n');
    });
  }

  async execAsync(sql) { return await this.send({ action: 'exec', sql }); }
  async runAsync(sql, params = []) { return await this.send({ action: 'run', sql, params }); }
  async getFirstAsync(sql, params = []) { return await this.send({ action: 'get_first', sql, params }); }
  async getAllAsync(sql, params = []) { return await this.send({ action: 'get_all', sql, params }); }
  async withTransactionAsync(fn) {
    await this.send({ action: 'begin' });
    try {
      const result = await fn();
      await this.send({ action: 'commit' });
      return result;
    } catch (err) {
      await this.send({ action: 'rollback' });
      throw err;
    }
  }

  close() { this.py.kill(); }
}

async function runTests() {
  console.log('===========================================================');
  console.log('TEST SUITE: services/paymentService.js');
  console.log('===========================================================');

  let passed = 0;
  let failed = 0;
  function assert(condition, message) {
    if (!condition) {
      failed++;
      console.error(`[FAIL] ${message}`);
    } else {
      passed++;
      console.log(`[PASS] ${message}`);
    }
  }

  const db = new SQLiteBridgeDB();
  const userId = 'user-pay-test';

  try {
    await runMigrations(db);
    console.log('[PASS] Migrations initialized.');

    // 1. Setup item and occurrence
    const itemId = 'bill-electricity';
    await itemRepo.createLifeItem(db, {
      id: itemId,
      user_id: userId,
      type: 'bill',
      title: 'Electricity Bill',
    }, {
      biller_name: 'State Power',
      bill_type: 'utility',
      amount_minor: 500000, // 5,000 INR
      currency: 'INR',
    });

    const occId = 'occ-elec-apr';
    await itemRepo.createOccurrence(db, {
      id: occId,
      item_id: itemId,
      user_id: userId,
      due_date: '2026-04-10',
      nominal_amount_minor: 500000,
      currency: 'INR',
    });
    assert(true, 'Item and occurrence created');

    // 2. Partial Payment: 2,000 INR out of 5,000 INR
    const p1Id = await paymentService.recordPayment(db, occId, userId, {
      amountMinor: 200000,
      currency: 'INR',
      paymentMethod: 'UPI',
    });
    assert(typeof p1Id === 'string', 'Partial payment recorded');

    let settlement = await paymentService.getOccurrenceSettlement(db, occId, userId);
    assert(settlement.settlement_status === 'partially_paid', 'Settlement status is partially_paid');
    assert(settlement.total_paid_minor === 200000, 'total_paid_minor is 200,000');
    assert(settlement.outstanding_balance_minor === 300000, 'outstanding_balance_minor is 300,000');
    assert(settlement.lifecycle_status === 'open', 'Occurrence remains open on partial payment');

    // 3. Complete Balance Payment: 3,000 INR
    const p2Id = await paymentService.recordPayment(db, occId, userId, {
      amountMinor: 300000,
      currency: 'INR',
      paymentMethod: 'CreditCard',
    });
    assert(typeof p2Id === 'string', 'Final payment recorded');

    settlement = await paymentService.getOccurrenceSettlement(db, occId, userId);
    assert(settlement.settlement_status === 'paid', 'Settlement status transitioned to paid');
    assert(settlement.outstanding_balance_minor === 0, 'outstanding_balance_minor is 0');
    assert(settlement.lifecycle_status === 'completed', 'Occurrence transitioned to completed');

    // 4. Test Succeeded Payment Immutability
    let immutabilityViolated = false;
    try {
      await paymentService.updatePaymentStatus(db, p1Id, userId, 'cancelled');
    } catch {
      immutabilityViolated = true;
    }
    assert(immutabilityViolated, 'Succeeded payment cannot change status (immutable)');

    // 5. Test Partial Refund: 1,000 INR on p1Id (2,000 INR)
    const ref1Id = await paymentService.recordRefund(db, p1Id, userId, {
      amountMinor: 100000,
      notes: 'Partial concession refund',
    });
    assert(typeof ref1Id === 'string', 'Partial refund recorded');

    settlement = await paymentService.getOccurrenceSettlement(db, occId, userId);
    assert(settlement.total_refunded_minor === 100000, 'total_refunded_minor is 100,000');
    assert(settlement.net_paid_minor === 400000, 'net_paid_minor is 400,000');
    assert(settlement.outstanding_balance_minor === 100000, 'outstanding_balance_minor reopened to 100,000');
    assert(settlement.lifecycle_status === 'open', 'Occurrence automatically reopened because net paid < nominal');

    // 6. Test Exceeding Refund Limit: Attempting to refund 1,500 INR when only 1,000 INR remains
    let refundExceeded = false;
    try {
      await paymentService.recordRefund(db, p1Id, userId, {
        amountMinor: 150000,
      });
    } catch {
      refundExceeded = true;
    }
    assert(refundExceeded, 'Refund exceeding original payment balance is rejected');

    // 7. Test Totals
    const totalPaid = await paymentService.getTotalPaid(db, itemId, userId);
    assert(totalPaid === 500000, 'getTotalPaid returns 500,000');

    const totalRefunded = await paymentService.getTotalRefunded(db, itemId, userId);
    assert(totalRefunded === 100000, 'getTotalRefunded returns 100,000');

    // 8. Payment history
    const history = await paymentService.getPaymentHistory(db, occId, userId);
    assert(history.length === 3, `Payment history contains 2 payments + 1 refund (got ${history.length})`);
    assert(history[2].transaction_type === 'refund', 'Refund record present in history');

  } catch (err) {
    failed++;
    console.error('[ERROR]', err);
  } finally {
    db.close();
  }

  console.log('===========================================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('===========================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
