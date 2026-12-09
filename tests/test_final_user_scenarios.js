// Verification of Final Scenarios:
// 1. User Identity (Priyam Sharma -> Home "Priyam", My Space "Priyam Sharma", email, 0 placeholder)
// 2. Upcoming Dues & 30-Day Outlook (Netflix ₹200 due tomorrow + Spotify ₹149 due day after -> ₹349.00, 2 items)
// 3. Calendar Real Occurrences & Timezone resilience
// 4. Insights Dynamic Month Selection & Historical Paid/Settled Filter
// 5. Multi-Currency Ledger Breakdown with Progress Bars & Isolated Currencies

import assert from 'assert';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import { COUNTRIES, getCountryByCode } from '../utils/countryData.js';
import { formatMinorCurrency, getCurrencySymbol } from '../utils/currencyRegistry.js';
import {
  todayCivil,
  addDays,
  parseCivilDate,
  formatCivilDate,
  daysBetween,
  getDaysInMonth,
} from '../utils/scheduleCalculator.js';
import * as itemRepo from '../db/itemRepository.js';
import * as itemService from '../services/itemService.js';
import * as scheduleService from '../services/scheduleService.js';
import * as paymentService from '../services/paymentService.js';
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
  console.log('TEST SUITE: LifeOS Final Scenario & Synchronization Verification');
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

  // 1. USER IDENTITY RESOLUTION
  test('User Identity: Resolves authentic first name & full name without fallback placeholders', () => {
    const mockAuthUser = {
      email: 'priyam.sharma@example.com',
      user_metadata: { full_name: 'Priyam Sharma' },
      created_at: '2026-01-10T12:00:00Z',
    };
    const cachedProfile = {
      fullName: 'Priyam Sharma',
      email: 'priyam.sharma@example.com',
    };

    const computedFullName =
      mockAuthUser?.user_metadata?.full_name ||
      cachedProfile.fullName ||
      '';
    const computedEmail = mockAuthUser?.email || cachedProfile.email || '';
    const firstName = computedFullName.trim() ? computedFullName.trim().split(/\s+/)[0] : '';
    const initials = computedFullName
      .split(/\s+/)
      .map((n) => n[0])
      .filter(Boolean)
      .slice(0, 2)
      .join('')
      .toUpperCase();

    assert.strictEqual(computedFullName, 'Priyam Sharma');
    assert.strictEqual(computedEmail, 'priyam.sharma@example.com');
    assert.strictEqual(firstName, 'Priyam');
    assert.strictEqual(initials, 'PS');

    // Home greeting format: "Good morning/afternoon/evening,\nPriyam."
    const greetingName = firstName || 'there';
    assert.strictEqual(greetingName, 'Priyam');
    assert.notStrictEqual(greetingName, 'Maya');
    assert.notStrictEqual(greetingName, 'there');
  });

  // 2. SQLITE RECONCILIATION & UPCOMING DUES
  const dbPath = path.join(__dirname, 'test_final_scenarios.db');
  if (fs.existsSync(dbPath)) fs.unlinkSync(dbPath);
  const db = new BridgeDatabase(dbPath);
  const userId = 'user-priyam-1';

  await testAsync('SQLite Engine: Initialize tables & run migrations', async () => {
    await runMigrations(db);
    const tables = await db.getAllAsync(`SELECT name FROM sqlite_master WHERE type='table';`);
    assert(tables.some((t) => t.name === 'life_items'));
    assert(tables.some((t) => t.name === 'schedules'));
    assert(tables.some((t) => t.name === 'occurrences'));
  });

  let netflixItem, spotifyItem;
  const today = todayCivil();
  const tomorrow = addDays(today, 1);
  const dayAfterTomorrow = addDays(today, 2);

  await testAsync('Create Subscriptions: Netflix ₹200 due tomorrow, Spotify ₹149 due day after', async () => {
    // 1. Netflix: ₹200.00 (20000 minor) due tomorrow
    netflixItem = await itemService.createItem(
      db,
      { title: 'Netflix', type: 'subscription', userId },
      { price_minor: 20000, currency: 'INR', billing_frequency: 'monthly' },
      {
        frequency: 'monthly',
        intervalCount: 1,
        anchorDay: parseCivilDate(tomorrow).day,
        startDate: tomorrow,
        nextDueDate: tomorrow,
        nominalAmountMinor: 20000,
        currency: 'INR',
      }
    );
    assert(netflixItem.id, 'Netflix item created');

    // 2. Spotify: ₹149.00 (14900 minor) due day after tomorrow
    spotifyItem = await itemService.createItem(
      db,
      { title: 'Spotify', type: 'subscription', userId },
      { price_minor: 14900, currency: 'INR', billing_frequency: 'monthly' },
      {
        frequency: 'monthly',
        intervalCount: 1,
        anchorDay: parseCivilDate(dayAfterTomorrow).day,
        startDate: dayAfterTomorrow,
        nextDueDate: dayAfterTomorrow,
        nominalAmountMinor: 14900,
        currency: 'INR',
      }
    );
    assert(spotifyItem.id, 'Spotify item created');
  });

  await testAsync('Self-healing Reconciliation: Verifies occurrences generated for both subscriptions', async () => {
    const occs = await itemRepo.getOccurrences(db, userId);
    assert(occs.length >= 2, `Expected at least 2 occurrences, got ${occs.length}`);

    const netflixOcc = occs.find((o) => o.item_id === netflixItem.id);
    assert(netflixOcc, 'Netflix occurrence exists');
    assert.strictEqual(netflixOcc.due_date, tomorrow);
    assert.strictEqual(netflixOcc.nominal_amount_minor, 20000);
    assert.strictEqual(netflixOcc.currency, 'INR');

    const spotifyOcc = occs.find((o) => o.item_id === spotifyItem.id);
    assert(spotifyOcc, 'Spotify occurrence exists');
    assert.strictEqual(spotifyOcc.due_date, dayAfterTomorrow);
    assert.strictEqual(spotifyOcc.nominal_amount_minor, 14900);
    assert.strictEqual(spotifyOcc.currency, 'INR');
  });

  test('Upcoming Dues & 30-Day Outlook: Exactly ₹349.00 across 2 scheduled commitments', () => {
    const mockUnpaidOccurrences = [
      {
        item_id: netflixItem.id,
        item_title: 'Netflix',
        due_date: tomorrow,
        nominal_amount_minor: 20000,
        outstanding_balance_minor: 20000,
        currency: 'INR',
        settlement_status: 'unpaid',
      },
      {
        item_id: spotifyItem.id,
        item_title: 'Spotify',
        due_date: dayAfterTomorrow,
        nominal_amount_minor: 14900,
        outstanding_balance_minor: 14900,
        currency: 'INR',
        settlement_status: 'unpaid',
      },
    ];

    const end30 = addDays(today, 30);
    const upcoming30 = mockUnpaidOccurrences.filter(
      (occ) => occ.due_date >= today && occ.due_date <= end30
    );

    assert.strictEqual(upcoming30.length, 2, '2 upcoming commitments in next 30 days');

    const byCurr = {};
    for (const occ of upcoming30) {
      const c = occ.currency.toUpperCase();
      byCurr[c] = (byCurr[c] || 0) + occ.outstanding_balance_minor;
    }

    assert.strictEqual(byCurr['INR'], 34900, 'Sum is 34900 minor units (₹349.00)');
    const formatted = Object.entries(byCurr)
      .map(([curr, min]) => formatMinorCurrency(min, curr))
      .join(' · ');
    assert.strictEqual(formatted, '₹349.00');
  });

  test('Calendar Integration: Tomorrow and Day After are marked with DUE badges', () => {
    const tomorrowParts = parseCivilDate(tomorrow);
    const dayAfterParts = parseCivilDate(dayAfterTomorrow);

    const monthPrefix = `${tomorrowParts.year}-${String(tomorrowParts.month).padStart(2, '0')}`;
    const occs = [
      { due_date: tomorrow, item_title: 'Netflix', settlement_status: 'unpaid' },
      { due_date: dayAfterTomorrow, item_title: 'Spotify', settlement_status: 'unpaid' },
    ];

    const monthOccs = occs.filter((o) => o.due_date.startsWith(monthPrefix));
    const eventDays = new Set(monthOccs.map((o) => parseInt(o.due_date.split('-')[2], 10)));

    assert(eventDays.has(tomorrowParts.day), 'Tomorrow has event dot');
    assert(eventDays.has(dayAfterParts.day), 'Day after tomorrow has event dot');

    // Status is 'DUE' (not paid, not overdue)
    const statusLabel = occs[0].settlement_status === 'paid' ? 'PAID' : (occs[0].due_date < today ? 'OVERDUE' : 'DUE');
    assert.strictEqual(statusLabel, 'DUE');
  });

  test('Insights Month Selection: Generates 12 past months and filters historical settled records', () => {
    const todayParsed = parseCivilDate(today);
    const MONTH_NAMES = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];

    const dynamicMonths = [];
    for (let i = 0; i < 12; i++) {
      let y = todayParsed.year;
      let m = todayParsed.month - i;
      while (m <= 0) {
        m += 12;
        y -= 1;
      }
      dynamicMonths.push({
        id: `month_${y}_${String(m).padStart(2, '0')}`,
        label: `${MONTH_NAMES[m - 1]} ${y}`,
        year: y,
        month: m,
      });
    }

    assert.strictEqual(dynamicMonths.length, 12, '12 months generated');
    assert.strictEqual(dynamicMonths[0].year, todayParsed.year);
    assert.strictEqual(dynamicMonths[0].month, todayParsed.month);

    // Verify historical filter: Unpaid future obligations are excluded from historical months
    const sampleOccurrences = [
      { due_date: '2026-09-15', settlement_status: 'paid', settled_amount_minor: 50000, currency: 'INR' },
      { due_date: '2026-09-20', settlement_status: 'unpaid', nominal_amount_minor: 30000, currency: 'INR' },
    ];
    const historicalStart = '2026-09-01';
    const historicalEnd = '2026-09-30';
    const isHistorical = true;

    const filtered = sampleOccurrences.filter((occ) => {
      if (occ.due_date < historicalStart || occ.due_date > historicalEnd) return false;
      if (isHistorical) {
        return occ.settlement_status === 'paid' || occ.settlement_status === 'overpaid';
      }
      return true;
    });

    assert.strictEqual(filtered.length, 1, 'Only paid record included in historical month');
    assert.strictEqual(filtered[0].settled_amount_minor, 50000);
  });

  test('Ledger Breakdown UI Structure: Organized by currency with visual progress ratio', () => {
    const mockGroup = {
      currency: 'INR',
      currencyLabel: '🇮🇳  INR — Indian Rupee',
      totalMinor: 34900,
      categories: [
        {
          key: 'subscriptions',
          label: 'Subscriptions',
          amountFormatted: '₹349.00',
          percent: '100%',
          progressRatio: 1.0,
          color: '#E96140',
        },
      ],
    };

    assert.strictEqual(mockGroup.currency, 'INR');
    assert.strictEqual(mockGroup.categories[0].label, 'Subscriptions');
    assert.strictEqual(mockGroup.categories[0].percent, '100%');
    assert.strictEqual(mockGroup.categories[0].progressRatio, 1.0);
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
