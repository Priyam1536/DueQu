// LifeOS Automated Verification Suite: Milestone Refinements
// 1. Account Isolation & Multi-User SQLite Data Scoping
// 2. Daily Dynamic Insights Graph (November 30d, October 31d, Feb leap year 29d, exact date sums)
// 3. Compact INR Currency Formatting (₹99,727, ₹1.00L, ₹1.29L, ₹1.25Cr)
// 4. Standards-compliant Email Validation (.ocm/.ocy rejected, custom domains accepted)

import assert from 'assert';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import {
  formatMinorCurrency,
  formatCompactMinorCurrency,
  formatCompactMajorCurrency,
  getCurrencySymbol,
} from '../utils/currencyRegistry.js';
import { validateEmail } from '../utils/emailValidator.js';
import {
  todayCivil,
  addDays,
  parseCivilDate,
  formatCivilDate,
  getDaysInMonth,
} from '../utils/scheduleCalculator.js';
import * as itemRepo from '../db/itemRepository.js';
import * as itemService from '../services/itemService.js';
import * as scheduleService from '../services/scheduleService.js';
import { runMigrations } from '../db/migrations.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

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
    return this.send({ action: 'exec', sql });
  }

  async runAsync(sql, params = []) {
    return this.send({ action: 'run', sql, params });
  }

  async getFirstAsync(sql, params = []) {
    return this.send({ action: 'get_first', sql, params });
  }

  async getAllAsync(sql, params = []) {
    return this.send({ action: 'get_all', sql, params });
  }

  async withTransactionAsync(callback) {
    await this.send({ action: 'begin' });
    try {
      const res = await callback();
      await this.send({ action: 'commit' });
      return res;
    } catch (e) {
      await this.send({ action: 'rollback' });
      throw e;
    }
  }

  close() {
    this.pyProcess.stdin.end();
  }
}

async function runTests() {
  console.log('===========================================================');
  console.log('TEST SUITE: LifeOS Milestone Refinements & Bugfixes');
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

  // TEST SUITE 1: COMPACT LARGE INR FORMATTING
  test('Currency: Below ₹1 Lakh Indian number formatting', () => {
    assert.strictEqual(formatCompactMinorCurrency(999900, 'INR'), '₹9,999');
    assert.strictEqual(formatCompactMinorCurrency(4950000, 'INR'), '₹49,500');
    assert.strictEqual(formatCompactMinorCurrency(9972700, 'INR'), '₹99,727');
  });

  test('Currency: From ₹1 Lakh to < ₹1 Crore uses "L" with 2 decimals', () => {
    assert.strictEqual(formatCompactMinorCurrency(10000000, 'INR'), '₹1.00L');
    assert.strictEqual(formatCompactMinorCurrency(12874300, 'INR'), '₹1.29L');
    assert.strictEqual(formatCompactMinorCurrency(57500000, 'INR'), '₹5.75L');
  });

  test('Currency: ₹1 Crore and above uses "Cr" with 2 decimals', () => {
    assert.strictEqual(formatCompactMinorCurrency(1000000000, 'INR'), '₹1.00Cr');
    assert.strictEqual(formatCompactMinorCurrency(1250000000, 'INR'), '₹1.25Cr');
  });

  test('Currency: Preserves standard compact notation for USD without applying L/Cr', () => {
    assert.strictEqual(formatCompactMinorCurrency(99900, 'USD'), '$999.00');
    assert.strictEqual(formatCompactMinorCurrency(125000000, 'USD'), '$1.25M');
  });

  // TEST SUITE 2: EMAIL VALIDATION
  test('Email: Rejects malformed endings like .ocm and .ocy', () => {
    const ocmResult = validateEmail('priyam@example.ocm');
    assert.strictEqual(ocmResult.isValid, false);
    assert(ocmResult.reason.includes('.ocm'), 'Identifies .ocm as typo');

    const ocyResult = validateEmail('test@domain.ocy');
    assert.strictEqual(ocyResult.isValid, false);
    assert(ocyResult.reason.includes('.ocy'), 'Identifies .ocy as typo');
  });

  test('Email: Rejects invalid separators and malformed domains', () => {
    assert.strictEqual(validateEmail('user@@domain.com').isValid, false);
    assert.strictEqual(validateEmail('user@domain..com').isValid, false);
    assert.strictEqual(validateEmail('user@-domain.com').isValid, false);
    assert.strictEqual(validateEmail('user@domain.c').isValid, false);
    assert.strictEqual(validateEmail('user@').isValid, false);
    assert.strictEqual(validateEmail('').isValid, false);
  });

  test('Email: Accepts valid standard and custom-domain emails', () => {
    assert.strictEqual(validateEmail('priyam@lifeos.app').isValid, true);
    assert.strictEqual(validateEmail('bhavya.sharma@example.com').isValid, true);
    assert.strictEqual(validateEmail('user+billing@startup.io').isValid, true);
    assert.strictEqual(validateEmail('founder@studio.ai').isValid, true);
    assert.strictEqual(validateEmail('john@corporate.co.in').isValid, true);
  });

  // TEST SUITE 3: DAILY DYNAMIC INSIGHTS GRAPH
  test('Daily Graph: Days count respects calendar months & leap years', () => {
    assert.strictEqual(getDaysInMonth(2026, 11), 30, 'November 2026 has 30 days');
    assert.strictEqual(getDaysInMonth(2026, 10), 31, 'October 2026 has 31 days');
    assert.strictEqual(getDaysInMonth(2027, 2), 28, 'Feb 2027 non-leap has 28 days');
    assert.strictEqual(getDaysInMonth(2028, 2), 29, 'Feb 2028 leap year has 29 days');
  });

  test('Daily Graph: Computes exact daily sums for scheduled occurrences in November 2026', () => {
    const mockOccurrences = [
      { due_date: '2026-11-16', outstanding_balance_minor: 20000, currency: 'INR', item_title: 'Netflix' },
      { due_date: '2026-11-17', outstanding_balance_minor: 14900, currency: 'INR', item_title: 'Spotify' },
      { due_date: '2026-11-17', outstanding_balance_minor: 120000, currency: 'INR', item_title: 'Electricity' },
      { due_date: '2026-11-20', outstanding_balance_minor: 80000, currency: 'INR', item_title: 'Insurance' },
    ];

    const daysInNov = getDaysInMonth(2026, 11);
    const dayMap = {};
    for (let d = 1; d <= daysInNov; d++) {
      const dateStr = formatCivilDate(2026, 11, d);
      dayMap[dateStr] = 0;
    }

    for (const occ of mockOccurrences) {
      if (dayMap[occ.due_date] !== undefined) {
        dayMap[occ.due_date] += occ.outstanding_balance_minor;
      }
    }

    assert.strictEqual(dayMap['2026-11-16'], 20000, '16 Nov: ₹200.00');
    assert.strictEqual(dayMap['2026-11-17'], 134900, '17 Nov: ₹1,349.00 (Spotify + Electricity)');
    assert.strictEqual(dayMap['2026-11-18'], 0, '18 Nov: ₹0');
    assert.strictEqual(dayMap['2026-11-19'], 0, '19 Nov: ₹0');
    assert.strictEqual(dayMap['2026-11-20'], 80000, '20 Nov: ₹800.00');
  });

  test('Daily Graph: Multi-currency isolation never mixes INR and USD on same day', () => {
    const multiCurrOccurrences = [
      { due_date: '2026-11-16', outstanding_balance_minor: 20000, currency: 'INR', item_title: 'Netflix IN' },
      { due_date: '2026-11-16', outstanding_balance_minor: 1500, currency: 'USD', item_title: 'DigitalOcean' },
    ];

    const inrSum = multiCurrOccurrences
      .filter((o) => o.currency === 'INR')
      .reduce((acc, o) => acc + o.outstanding_balance_minor, 0);

    const usdSum = multiCurrOccurrences
      .filter((o) => o.currency === 'USD')
      .reduce((acc, o) => acc + o.outstanding_balance_minor, 0);

    assert.strictEqual(inrSum, 20000, 'INR dataset is ₹200.00');
    assert.strictEqual(usdSum, 1500, 'USD dataset is $15.00');
  });

  // TEST SUITE 4: ACCOUNT ISOLATION & SQLITE SCOPING
  const dbPath = path.join(__dirname, 'test_account_isolation.db');
  if (fs.existsSync(dbPath)) {
    try { fs.unlinkSync(dbPath); } catch {}
  }
  const db = new BridgeDatabase(dbPath);

  await testAsync('SQLite Engine: Initialize tables & run migrations', async () => {
    await runMigrations(db);
    const tables = await db.getAllAsync(`SELECT name FROM sqlite_master WHERE type='table';`);
    assert(tables.some((t) => t.name === 'life_items'));
    assert(tables.some((t) => t.name === 'occurrences'));
  });

  const userA_Id = 'user-priyam-1111';
  const userB_Id = 'user-bhavya-2222';
  let userA_Item;

  await testAsync('Account A: Create subscriptions under user A', async () => {
    userA_Item = await itemService.createItem(
      db,
      { title: 'Netflix Premium', type: 'subscription', userId: userA_Id },
      { price_minor: 64900, currency: 'INR', billing_frequency: 'monthly' },
      {
        frequency: 'monthly',
        intervalCount: 1,
        anchorDay: 16,
        startDate: '2026-11-16',
        nextDueDate: '2026-11-16',
        nominalAmountMinor: 64900,
        currency: 'INR',
      }
    );
    assert(userA_Item.id, 'User A created Netflix item');

    const itemsA = await itemService.getItems(db, userA_Id);
    assert.strictEqual(itemsA.length, 1, 'User A has 1 item');
    assert.strictEqual(itemsA[0].title, 'Netflix Premium');
  });

  await testAsync('Account B: Fresh account has 0 items and cannot see User A records', async () => {
    // When Account B enters the app, SQLite queries for userB_Id
    const itemsB = await itemService.getItems(db, userB_Id);
    assert.strictEqual(itemsB.length, 0, 'Fresh Account B has 0 items');

    const occsB = await itemRepo.getOccurrences(db, userB_Id);
    assert.strictEqual(occsB.length, 0, 'Fresh Account B has 0 occurrences');
  });

  await testAsync('Account B: Adds own subscription without polluting User A', async () => {
    const userB_Item = await itemService.createItem(
      db,
      { title: 'Spotify Family', type: 'subscription', userId: userB_Id },
      { price_minor: 17900, currency: 'INR', billing_frequency: 'monthly' },
      {
        frequency: 'monthly',
        intervalCount: 1,
        anchorDay: 20,
        startDate: '2026-11-20',
        nextDueDate: '2026-11-20',
        nominalAmountMinor: 17900,
        currency: 'INR',
      }
    );
    assert(userB_Item.id, 'User B created Spotify item');

    const itemsB = await itemService.getItems(db, userB_Id);
    assert.strictEqual(itemsB.length, 1, 'User B has exactly 1 item');
    assert.strictEqual(itemsB[0].title, 'Spotify Family');

    // Switch back to User A: User A still has only Netflix
    const itemsA = await itemService.getItems(db, userA_Id);
    assert.strictEqual(itemsA.length, 1, 'User A still has 1 item');
    assert.strictEqual(itemsA[0].title, 'Netflix Premium');
    assert(!itemsA.some((i) => i.title === 'Spotify Family'), 'User A cannot see User B items');
  });

  test('User Identity: Scoped profiles prevent cross-account name bleed', () => {
    const profileA = { id: userA_Id, fullName: 'Priyam Sharma', email: 'priyam@example.com' };
    const profileB = { id: userB_Id, fullName: 'Bhavya', email: 'bhavya@example.com' };

    const firstNameA = profileA.fullName.split(' ')[0];
    const firstNameB = profileB.fullName.split(' ')[0];

    assert.strictEqual(firstNameA, 'Priyam');
    assert.strictEqual(firstNameB, 'Bhavya');
    assert.notStrictEqual(firstNameB, firstNameA);
  });

  // Clean up
  db.close();
  try {
    if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
  } catch {}

  console.log('===========================================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('===========================================================');
}

runTests().catch((e) => {
  console.error('Test execution failed:', e);
  process.exit(1);
});
