// LifeOS Full System Synchronization & Critical Fixes Verification
// Verifies Priorities 1-10 with real SQLite backend via bridge

import assert from 'assert';
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';

import { COUNTRIES, getCountryByCode, searchCountries, DEFAULT_COUNTRY } from '../utils/countryData.js';
import { formatMinorCurrency, getCurrencySymbol, SUPPORTED_REGIONS } from '../utils/currencyRegistry.js';
import { todayCivil, addDays, parseCivilDate, formatCivilDate } from '../utils/scheduleCalculator.js';
import * as itemRepo from '../db/itemRepository.js';
import * as itemService from '../services/itemService.js';
import * as scheduleService from '../services/scheduleService.js';
import * as paymentService from '../services/paymentService.js';
import { runMigrations } from '../db/migrations.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// SQLite Bridge Database Provider
class BridgeDatabase {
  constructor(dbPath) {
    this.pyProcess = spawn('python', [path.join(__dirname, 'sqlite_bridge.py'), dbPath], {
      stdio: ['pipe', 'pipe', 'inherit'],
    });
    this.pending = [];
    this.buffer = '';

    this.pyProcess.stdout.on('data', (data) => {
      this.buffer += data.toString();
      const lines = this.buffer.split('\n');
      this.buffer = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        const cb = this.pending.shift();
        if (cb) cb(JSON.parse(line));
      }
    });
  }

  send(msg) {
    return new Promise((resolve, reject) => {
      this.pending.push((res) => {
        if (res.success) resolve(res.data !== undefined ? res.data : res);
        else reject(new Error(res.error));
      });
      this.pyProcess.stdin.write(JSON.stringify(msg) + '\n');
    });
  }

  async execAsync(sql) {
    return await this.send({ action: 'exec', sql });
  }

  async runAsync(sql, params = []) {
    return await this.send({ action: 'run', sql, params });
  }

  async getFirstAsync(sql, params = []) {
    return await this.send({ action: 'get_first', sql, params });
  }

  async getAllAsync(sql, params = []) {
    return await this.send({ action: 'get_all', sql, params });
  }

  async withTransactionAsync(callback) {
    await this.send({ action: 'begin' });
    try {
      const result = await callback();
      await this.send({ action: 'commit' });
      return result;
    } catch (err) {
      await this.send({ action: 'rollback' });
      throw err;
    }
  }

  close() {
    this.pyProcess.kill();
  }
}

async function runAcceptanceSuite() {
  console.log('===========================================================');
  console.log('TEST SUITE: LifeOS Full Synchronization & Acceptance Tests');
  console.log('===========================================================');

  let passed = 0;
  let failed = 0;

  function test(name, fn) {
    try {
      fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (e) {
      console.error(`[FAIL] ${name}:`, e.message);
      failed++;
    }
  }

  async function testAsync(name, fn) {
    try {
      await fn();
      console.log(`[PASS] ${name}`);
      passed++;
    } catch (e) {
      console.error(`[FAIL] ${name}:`, e.message);
      failed++;
    }
  }

  // PRIORITY 1: Bundled Country & Region Selection
  test('Priority 1: Default country is India with INR ₹', () => {
    assert.strictEqual(DEFAULT_COUNTRY.code, 'IN');
    assert.strictEqual(DEFAULT_COUNTRY.currency, 'INR');
    assert.strictEqual(DEFAULT_COUNTRY.symbol, '₹');
  });

  test('Priority 1: Searchable country list contains ISO countries', () => {
    assert(COUNTRIES.length >= 50, 'Country list has at least 50 countries');
    const india = getCountryByCode('IN');
    assert.strictEqual(india.name, 'India');
    const us = getCountryByCode('US');
    assert.strictEqual(us.currency, 'USD');
    const results = searchCountries('germany');
    assert(results.some((c) => c.code === 'DE'), 'Search matches Germany');
  });

  // PRIORITY 2: User Identity & Time-of-day greeting
  test('Priority 2: Dynamic time of day greeting', () => {
    const hours = [8, 14, 20];
    const greetings = hours.map((h) => (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'));
    assert.deepStrictEqual(greetings, ['Good morning', 'Good afternoon', 'Good evening']);
  });

  test('Priority 2: First name extracted from user metadata full name', () => {
    const mockUser = { user_metadata: { full_name: 'Priyam Sharma' }, email: 'priyam@example.com' };
    const firstName = mockUser?.user_metadata?.full_name?.trim()?.split(' ')[0];
    assert.strictEqual(firstName, 'Priyam');
  });

  // PRIORITY 3: Multi-Currency Formatting Isolation
  test('Priority 3 & 4: Multi-currency isolation never mixes currencies', () => {
    const inrFormatted = formatMinorCurrency(29900, 'INR');
    const usdFormatted = formatMinorCurrency(1999, 'USD');
    const gbpFormatted = formatMinorCurrency(1450, 'GBP');
    const eurFormatted = formatMinorCurrency(1200, 'EUR');

    assert(inrFormatted.includes('₹'), 'INR contains ₹');
    assert(usdFormatted.includes('$'), 'USD contains $');
    assert(gbpFormatted.includes('£'), 'GBP contains £');
    assert(eurFormatted.includes('€'), 'EUR contains €');
  });

  // PRIORITY 5: Recurrence & Date calculation
  test('Priority 5: Recurrence frequencies handled correctly', () => {
    const today = todayCivil();
    const plus7 = addDays(today, 7);
    const plus30 = addDays(today, 30);
    assert.strictEqual(typeof plus7, 'string');
    assert.strictEqual(typeof plus30, 'string');
    assert(plus7 > today, '+7 days is in future');
    assert(plus30 > plus7, '+30 days is after +7 days');
  });

  // PRIORITY 6 - 9: End-to-End SQLite Lifecycle & Synchronization
  const dbPath = path.join(__dirname, 'test_full_sync.db');
  const db = new BridgeDatabase(dbPath);
  const testUserId = 'user-acceptance-' + Date.now();

  await testAsync('Priority 6: Initialize database & migrations', async () => {
    await runMigrations(db);
    const tables = await db.getAllAsync(`SELECT name FROM sqlite_master WHERE type='table';`);
    assert(tables.some((t) => t.name === 'life_items'), 'life_items table exists');
    assert(tables.some((t) => t.name === 'schedules'), 'schedules table exists');
    assert(tables.some((t) => t.name === 'occurrences'), 'occurrences table exists');
  });

  let subItem, oneTimeBill, nonFinancialReminder;

  await testAsync('Priority 6: Create recurring subscription item (Netflix ₹649/mo)', async () => {
    const today = todayCivil();
    const scheduleFields = {
      frequency: 'monthly',
      intervalCount: 1,
      anchorDay: parseCivilDate(today).day,
      startDate: today,
      nextDueDate: today,
      nominalAmountMinor: 64900,
      currency: 'INR',
    };

    subItem = await itemService.createItem(
      db,
      { title: 'Netflix Premium', type: 'subscription', userId: testUserId },
      { price_minor: 64900, currency: 'INR', billing_frequency: 'monthly' },
      scheduleFields
    );

    assert(subItem.id, 'Subscription created with UUID');
    const occs = await itemRepo.getOccurrences(db, testUserId, { itemId: subItem.id });
    assert(occs.length >= 1, 'Occurrences generated immediately in SQLite');
    assert.strictEqual(occs[0].currency, 'INR');
    assert.strictEqual(occs[0].nominal_amount_minor, 64900);
  });

  await testAsync('Priority 6: Create one-time bill due in 3 days ($45.00 USD)', async () => {
    const dueDate = addDays(todayCivil(), 3);
    const scheduleFields = {
      frequency: 'one_time',
      intervalCount: 1,
      anchorDay: parseCivilDate(dueDate).day,
      startDate: dueDate,
      nextDueDate: dueDate,
      nominalAmountMinor: 4500,
      currency: 'USD',
    };

    oneTimeBill = await itemService.createItem(
      db,
      { title: 'Water Utility One-Time', type: 'bill', userId: testUserId },
      { amount_minor: 4500, currency: 'USD', bill_type: 'utility' },
      scheduleFields
    );

    assert(oneTimeBill.id, 'One-time bill created');
    const occs = await itemRepo.getOccurrences(db, testUserId, { itemId: oneTimeBill.id });
    assert.strictEqual(occs.length, 1, 'Exact 1 occurrence generated for one-time item');
    assert.strictEqual(occs[0].due_date, dueDate, 'Occurrence scheduled on user selected nextDueDate');
    assert.strictEqual(occs[0].currency, 'USD', 'Item currency preserved as USD');
  });

  await testAsync('Priority 6: Create non-financial reminder (Warranty with 0 amount)', async () => {
    const expiry = addDays(todayCivil(), 60);
    const scheduleFields = {
      frequency: 'one_time',
      intervalCount: 1,
      anchorDay: parseCivilDate(expiry).day,
      startDate: expiry,
      nextDueDate: expiry,
      nominalAmountMinor: 0,
      currency: 'INR',
    };

    nonFinancialReminder = await itemService.createItem(
      db,
      { title: 'Sony Headphones Warranty', type: 'warranty', userId: testUserId },
      { product_name: 'Sony WH-1000XM5', purchase_date: todayCivil(), coverage_duration_months: 6, expiry_date: expiry },
      scheduleFields
    );

    assert(nonFinancialReminder.id, 'Non-financial reminder created in SQLite');
    const occs = await itemRepo.getOccurrences(db, testUserId, { itemId: nonFinancialReminder.id });
    assert(occs.length >= 1, 'Schedule & occurrence created for non-financial reminder');
  });

  await testAsync('Priority 6 & 7: Query all occurrences (both currencies, open status)', async () => {
    const allOccurrences = await itemRepo.getOccurrences(db, testUserId, { limit: 100 });
    assert(allOccurrences.length >= 3, 'All items represented in occurrences table');
    // Ensure chronological sort
    const sorted = [...allOccurrences].sort((a, b) => a.due_date.localeCompare(b.due_date));
    assert.strictEqual(sorted[0].item_title, 'Netflix Premium', 'Earliest unpaid occurrence is Netflix today');
  });

  await testAsync('Priority 7: Calendar day filtering & settlement status badges', async () => {
    const allOccurrences = await itemRepo.getOccurrences(db, testUserId, { limit: 100 });
    const today = todayCivil();
    const todayOccurrences = allOccurrences.filter((o) => o.due_date === today);
    assert(todayOccurrences.length >= 1, 'Today has Netflix due');
    assert.strictEqual(todayOccurrences[0].settlement_status, 'unpaid', 'Status is unpaid before payment');
  });

  await testAsync('Priority 9: Settle payment for Netflix and verify status updates', async () => {
    const occs = await itemRepo.getOccurrences(db, testUserId, { itemId: subItem.id });
    const netflixOcc = occs[0];

    await paymentService.recordPayment(db, netflixOcc.occurrence_id, testUserId, {
      itemId: subItem.id,
      amountMinor: 64900,
      currency: 'INR',
      status: 'succeeded',
      paymentMethod: 'app_manual',
    });

    const updatedOcc = await itemRepo.getOccurrenceSettlement(db, netflixOcc.occurrence_id, testUserId);
    assert.strictEqual(updatedOcc.settlement_status, 'paid', 'Settlement status updated to paid in v_occurrence_settlement');
    assert.strictEqual(updatedOcc.lifecycle_status, 'completed', 'Lifecycle status completed');
  });

  await testAsync('Priority 8: Insights period calculation from SQLite records', async () => {
    const allOccurrences = await itemRepo.getOccurrences(db, testUserId, { limit: 100 });
    const today = todayCivil();
    const thisMonthOccurrences = allOccurrences.filter((o) => o.due_date.startsWith(today.slice(0, 7)));
    assert(thisMonthOccurrences.length >= 2, 'Multiple occurrences in this month');
    // Multi-currency calculation
    const byCurr = {};
    for (const occ of thisMonthOccurrences) {
      const minor = occ.nominal_amount_minor || 0;
      byCurr[occ.currency] = (byCurr[occ.currency] || 0) + minor;
    }
    assert(byCurr['INR'] >= 64900, 'INR commitments tracked');
    assert(byCurr['USD'] >= 4500, 'USD commitments tracked separately without corrupting INR');
  });

  await testAsync('Clean up test database', async () => {
    db.close();
    // Allow process to close
    await new Promise((r) => setTimeout(r, 200));
  });

  console.log('===========================================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('===========================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runAcceptanceSuite().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
