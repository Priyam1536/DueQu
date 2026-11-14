// Test Suite: services/itemService.js with Real SQLite Engine
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { runMigrations } from '../db/migrations.js';
import * as itemService from '../services/itemService.js';
import * as paymentService from '../services/paymentService.js';
import { todayCivil } from '../utils/scheduleCalculator.js';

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
  console.log('TEST SUITE: services/itemService.js');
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
  const userId = 'user-item-service';

  try {
    await runMigrations(db);
    console.log('[PASS] Migrations initialized.');

    // 1. Create Subscription with automatic schedule & occurrences
    const sub = await itemService.createItem(
      db,
      {
        userId,
        type: 'subscription',
        title: 'Spotify Family',
        category: 'Entertainment',
      },
      {
        provider: 'Spotify AB',
        planName: 'Family 6 Accounts',
        priceMinor: 19900, // 199.00 INR
        currency: 'INR',
        billingFrequency: 'monthly',
      }
    );

    assert(sub !== null, 'Subscription created');
    assert(sub.title === 'Spotify Family', 'Item title matches');
    assert(sub.details.price_minor === 19900, 'Price minor matches');
    assert(sub.schedule !== null, 'Active schedule automatically created');
    assert(sub.schedule.frequency === 'monthly', 'Schedule frequency is monthly');

    // 2. Create Warranty with automatic expiration occurrence
    const war = await itemService.createItem(
      db,
      {
        userId,
        type: 'warranty',
        title: 'Sony Headphones WH-1000XM5',
        category: 'Electronics',
      },
      {
        productName: 'WH-1000XM5',
        manufacturer: 'Sony',
        purchaseDate: '2025-01-15',
        purchasePriceMinor: 2999000,
        coverageDurationMonths: 24,
        expiryDate: '2027-01-15',
      }
    );
    assert(war !== null, 'Warranty created');
    assert(war.details.coverage_duration_months === 24, 'Warranty coverage duration matches');
    assert(war.schedule !== null, 'Warranty expiration schedule created');
    assert(war.schedule.frequency === 'one_time', 'Warranty schedule is one_time');

    // 3. Create Bill with monthly schedule
    const bill = await itemService.createItem(
      db,
      {
        userId,
        type: 'bill',
        title: 'Fiber Internet',
      },
      {
        billerName: 'Airtel',
        billType: 'utility',
        amountMinor: 99900,
        currency: 'INR',
      }
    );
    assert(bill !== null, 'Bill created');
    assert(bill.details.amount_minor === 99900, 'Bill amount matches');

    // 4. Create Insurance
    const ins = await itemService.createItem(
      db,
      {
        userId,
        type: 'insurance',
        title: 'Car Insurance Comprehensive',
      },
      {
        provider: 'HDFC ERGO',
        policyNumber: 'HDFC-AUTO-99881',
        policyType: 'vehicle',
        premiumAmountMinor: 1800000,
        coverageAmountMinor: 120000000,
        coverageStartDate: '2026-01-01',
        coverageEndDate: '2027-01-01',
      }
    );
    assert(ins !== null, 'Insurance created');
    assert(ins.details.provider === 'HDFC ERGO', 'Insurance provider matches');

    // 5. Create Document
    const doc = await itemService.createItem(
      db,
      {
        userId,
        type: 'document',
        title: 'Passport Copy',
      },
      {
        documentType: 'id',
        issuer: 'Republic of India',
        documentNumberMasked: 'P****992',
        issueDate: '2020-05-10',
        expiryDate: '2030-05-10',
      }
    );
    assert(doc !== null, 'Document created');
    assert(doc.details.document_type === 'id', 'Document type matches');

    // 6. Validation Failure Rejection
    let validationFailed = false;
    try {
      await itemService.createItem(
        db,
        { userId, type: 'subscription', title: '' }, // empty title
        { priceMinor: -50 } // negative price
      );
    } catch {
      validationFailed = true;
    }
    assert(validationFailed, 'Invalid item rejected upfront by validation');

    // 7. Test getItems with filters
    const allSubs = await itemService.getItems(db, userId, { type: 'subscription' });
    assert(allSubs.length === 1 && allSubs[0].id === sub.id, 'getItems filtered by type=subscription');

    // 8. Test updateItem
    const updatedSub = await itemService.updateItem(
      db,
      sub.id,
      userId,
      { title: 'Spotify Family Updated' },
      { price_minor: 22900 }
    );
    assert(updatedSub.title === 'Spotify Family Updated', 'Item title updated');
    assert(updatedSub.details.price_minor === 22900, 'Item price updated');

    // 9. Record payment and check financialSummary on getItemById
    const payments = await db.getAllAsync(`SELECT id FROM occurrences WHERE item_id = ?;`, [sub.id]);
    if (payments.length > 0) {
      await paymentService.recordPayment(db, payments[0].id, userId, {
        amountMinor: 22900,
        currency: 'INR',
      });
    }

    const fetchedSub = await itemService.getItemById(db, sub.id, userId);
    assert(fetchedSub.financialSummary.totalPaidMinor === 22900, 'financialSummary reflects recorded payment');
    assert(fetchedSub.financialSummary.netPaidMinor === 22900, 'netPaidMinor matches');

    // 10. Pause and Resume Item
    const pausedSub = await itemService.pauseItem(db, sub.id, userId);
    assert(pausedSub.lifecycle_status === 'paused', 'Item lifecycle_status is paused');
    assert(pausedSub.schedule.is_active === 0, 'Schedule deactivated on pause');

    const resumedSub = await itemService.resumeItem(db, sub.id, userId);
    assert(resumedSub.lifecycle_status === 'active', 'Item lifecycle_status resumed to active');
    assert(resumedSub.schedule.is_active === 1, 'Schedule reactivated on resume');

    // 11. Archive and Unarchive Item
    const archivedSub = await itemService.archiveItem(db, sub.id, userId);
    assert(archivedSub.is_archived === 1, 'Item archived');
    assert(archivedSub.schedule.is_active === 0, 'Schedule deactivated on archive');

    const unarchivedSub = await itemService.unarchiveItem(db, sub.id, userId);
    assert(unarchivedSub.is_archived === 0, 'Item unarchived');
    assert(unarchivedSub.schedule.is_active === 1, 'Schedule reactivated on unarchive');

    // 12. Cancel Item
    const cancelledSub = await itemService.cancelItem(db, sub.id, userId);
    assert(cancelledSub.lifecycle_status === 'cancelled', 'Item cancelled');
    assert(cancelledSub.schedule.is_active === 0, 'Schedule cancelled');

    // 13. Refresh Items
    const refreshResult = await itemService.refreshItems(db, userId);
    assert(typeof refreshResult.activeSchedulesCount === 'number', 'refreshItems ran for active schedules');

    // 14. Soft Delete Item
    await itemService.deleteItem(db, sub.id, userId);
    const deletedSub = await itemService.getItemById(db, sub.id, userId);
    assert(deletedSub === null, 'Soft-deleted item not returned by getItemById');

    const itemsRemaining = await itemService.getItems(db, userId);
    assert(!itemsRemaining.some(i => i.id === sub.id), 'Soft-deleted item excluded from getItems');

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
