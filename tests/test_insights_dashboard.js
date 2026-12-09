// LifeOS Automated Acceptance & Integration Test Suite: Insights & Financial Intelligence Dashboard
// Tests all 14 mandatory functional, architectural, and visual requirements.

import assert from 'assert';
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

import {
  formatMinorCurrency,
  formatCompactMinorCurrency,
  formatCompactMajorCurrency,
} from '../utils/currencyRegistry.js';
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
import * as paymentService from '../services/paymentService.js';
import {
  getPeriodDateRange,
  calculateFinancialOverview,
  calculateSpendingBreakdown,
  calculateMonthlyComparison,
  calculate30DayOutlook,
  calculateRecentTransactions,
  resolveCategoryKey,
} from '../services/insightsService.js';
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
  console.log('TEST SUITE: Insights Financial Intelligence Dashboard');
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

  const testDbPath = path.join(__dirname, 'test_insights_dashboard.db');
  if (fs.existsSync(testDbPath)) {
    try { fs.unlinkSync(testDbPath); } catch {}
  }

  const db = new BridgeDatabase(testDbPath);
  await runMigrations(db);

  const USER_A = '11111111-1111-1111-1111-111111111111';
  const USER_B = '22222222-2222-2222-2222-222222222222';
  const TODAY = todayCivil();
  const novRange = getPeriodDateRange('this_month', 'IN', TODAY);

  try {
    // -------------------------------------------------------------
    // Requirement 1: Fresh user with no records sees clean empty states
    // -------------------------------------------------------------
    await testAsync('1. Fresh user sees clean empty states without errors', async () => {
      const payments = await paymentService.getUserPayments(db, USER_A);
      const occurrences = await itemRepo.getOccurrences(db, USER_A);
      const items = await itemService.getItems(db, USER_A);

      assert.strictEqual(payments.length, 0);
      assert.strictEqual(occurrences.length, 0);
      assert.strictEqual(items.length, 0);

      const overview = calculateFinancialOverview({
        payments,
        occurrences,
        periodDates: novRange,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      assert.strictEqual(overview.totalSpentFormatted, '₹0.00');
      assert.strictEqual(overview.upcomingDuesFormatted, '₹0.00');
      assert.strictEqual(overview.paymentsCompletedCount, 0);
      assert.strictEqual(overview.paymentsRemainingCount, 0);

      const breakdown = calculateSpendingBreakdown({
        payments,
        occurrences,
        items,
        periodDates: novRange,
        primaryCurrency: 'INR',
      });
      assert.strictEqual(breakdown.length, 0); // Empty breakdown triggers empty state card in UI

      const outlook = calculate30DayOutlook({
        occurrences,
        items,
        primaryCurrency: 'INR',
        today: TODAY,
      });
      assert.strictEqual(outlook.upcomingCount, 0);
      assert.strictEqual(outlook.scheduledItems.length, 0);

      const recentTx = calculateRecentTransactions({
        payments,
        items,
        primaryCurrency: 'INR',
      });
      assert.strictEqual(recentTx.length, 0); // Empty transactions triggers empty state in UI
    });

    // -------------------------------------------------------------
    // Requirement 2: Adding a subscription does NOT increase historical spending before payment
    // -------------------------------------------------------------
    let subItemA;
    await testAsync('2. Adding a subscription does not increase Total Spent before payment', async () => {
      const dueDate = addDays(TODAY, 5); // 5 days from today
      subItemA = await itemService.createItem(
        db,
        { userId: USER_A, title: 'Netflix India', type: 'subscription', category: 'subscription' },
        { price_minor: 64900, currency: 'INR', billing_frequency: 'monthly', plan_name: 'Premium' },
        { frequency: 'monthly', startDate: dueDate, nominalAmountMinor: 64900, currency: 'INR' }
      );

      const payments = await paymentService.getUserPayments(db, USER_A);
      const occurrences = await itemRepo.getOccurrences(db, USER_A);

      assert.strictEqual(payments.length, 0);
      assert.ok(occurrences.length >= 1);
      assert.strictEqual(occurrences[0].settlement_status, 'unpaid');

      const overview = calculateFinancialOverview({
        payments,
        occurrences,
        periodDates: novRange,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      // Total spent MUST remain 0!
      assert.strictEqual(overview.totalSpentFormatted, '₹0.00');
      // Upcoming dues MUST reflect the 649.00
      assert.strictEqual(overview.upcomingDuesFormatted, '₹649.00');
      assert.strictEqual(overview.upcomingCount, 1);
      assert.strictEqual(overview.paymentsCompletedCount, 0);
      assert.strictEqual(overview.paymentsRemainingCount, 1);
    });

    // -------------------------------------------------------------
    // Requirement 3: Recording a payment updates Total Spent
    // -------------------------------------------------------------
    let paidPaymentId;
    await testAsync('3. Recording a payment updates Total Spent and reduces Upcoming Dues', async () => {
      const occurrences = await itemRepo.getOccurrences(db, USER_A);
      const occ = occurrences[0];

      paidPaymentId = await paymentService.recordPayment(db, occ.occurrence_id, USER_A, {
        itemId: subItemA.id,
        amountMinor: 64900,
        currency: 'INR',
        status: 'succeeded',
        paidAt: `${TODAY}T12:00:00Z`,
        notes: 'Marked paid from LifeOS app',
      });

      const paymentsAfter = await paymentService.getUserPayments(db, USER_A);
      const occurrencesAfter = await itemRepo.getOccurrences(db, USER_A);

      assert.strictEqual(paymentsAfter.length, 1);
      assert.strictEqual(paymentsAfter[0].status, 'succeeded');
      assert.strictEqual(occurrencesAfter[0].settlement_status, 'paid');

      const overview = calculateFinancialOverview({
        payments: paymentsAfter,
        occurrences: occurrencesAfter,
        periodDates: novRange,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      // Total spent is now ₹649.00
      assert.strictEqual(overview.totalSpentFormatted, '₹649.00');
      // Upcoming dues is now ₹0.00
      assert.strictEqual(overview.upcomingDuesFormatted, '₹0.00');
      assert.strictEqual(overview.upcomingCount, 0);
      assert.strictEqual(overview.paymentsCompletedCount, 1);
      assert.strictEqual(overview.paymentsRemainingCount, 0);
    });

    // -------------------------------------------------------------
    // Requirement 4 & 5: Adding unpaid occurrence updates 30-Day Outlook; paying removes it
    // -------------------------------------------------------------
    let billItem;
    await testAsync('4 & 5. Adding unpaid occurrence updates 30-Day Outlook; paying removes it', async () => {
      const billDue = addDays(TODAY, 10);
      billItem = await itemService.createItem(
        db,
        { userId: USER_A, title: 'Electricity Bill', type: 'bill', category: 'bill' },
        { amount_minor: 250000, currency: 'INR', bill_type: 'utility' },
        { frequency: 'monthly', startDate: billDue, nominalAmountMinor: 250000, currency: 'INR' }
      );

      const items = await itemService.getItems(db, USER_A);
      let occurrences = await itemRepo.getOccurrences(db, USER_A);

      let outlook = calculate30DayOutlook({
        occurrences,
        items,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      assert.strictEqual(outlook.upcomingCount, 1);
      assert.strictEqual(outlook.totalUpcomingFormatted, '₹2,500.00');
      assert.strictEqual(outlook.scheduledItems.length, 1);
      assert.strictEqual(outlook.scheduledItems[0].title, 'Electricity Bill');
      assert.strictEqual(outlook.scheduledItems[0].status, 'DUE');

      // Now pay the electricity bill
      const billOcc = occurrences.find((o) => o.item_id === billItem.id);
      await paymentService.recordPayment(db, billOcc.occurrence_id, USER_A, {
        itemId: billItem.id,
        amountMinor: 250000,
        currency: 'INR',
        status: 'succeeded',
        paidAt: `${TODAY}T14:00:00Z`,
      });

      occurrences = await itemRepo.getOccurrences(db, USER_A);
      outlook = calculate30DayOutlook({
        occurrences,
        items,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      // Should be removed from upcoming outlook
      assert.strictEqual(outlook.upcomingCount, 0);
      assert.strictEqual(outlook.scheduledItems.length, 0);
    });

    // -------------------------------------------------------------
    // Requirement 6: Partial payments update outstanding balances correctly
    // -------------------------------------------------------------
    let loanItem;
    let loanOccId;
    let loanPaymentId;
    await testAsync('6. Partial payments update outstanding balances correctly', async () => {
      const loanDue = addDays(TODAY, 12);
      loanItem = await itemService.createItem(
        db,
        { userId: USER_A, title: 'Car Loan EMI', type: 'bill', category: 'bill' },
        { amount_minor: 1000000, currency: 'INR', bill_type: 'emi' }, // ₹10,000 EMI
        { frequency: 'monthly', startDate: loanDue, nominalAmountMinor: 1000000, currency: 'INR' }
      );

      let occurrences = await itemRepo.getOccurrences(db, USER_A);
      const loanOcc = occurrences.find((o) => o.item_id === loanItem.id);
      loanOccId = loanOcc.occurrence_id;

      // Make a partial payment of ₹4,000 (400,000 minor)
      loanPaymentId = await paymentService.recordPayment(db, loanOccId, USER_A, {
        itemId: loanItem.id,
        amountMinor: 400000,
        currency: 'INR',
        status: 'succeeded',
        paidAt: `${TODAY}T15:00:00Z`,
      });

      occurrences = await itemRepo.getOccurrences(db, USER_A);
      const updatedLoanOcc = occurrences.find((o) => o.occurrence_id === loanOccId);

      assert.strictEqual(updatedLoanOcc.settlement_status, 'partially_paid');
      assert.strictEqual(updatedLoanOcc.outstanding_balance_minor, 600000); // Remaining ₹6,000

      const items = await itemService.getItems(db, USER_A);
      const outlook = calculate30DayOutlook({
        occurrences,
        items,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      assert.strictEqual(outlook.upcomingCount, 1);
      assert.strictEqual(outlook.scheduledItems[0].status, 'PARTIAL');
      assert.strictEqual(outlook.scheduledItems[0].amountFormatted, '₹6,000.00');
    });

    // -------------------------------------------------------------
    // Requirement 7: Refunds are reflected correctly in financial analytics
    // -------------------------------------------------------------
    await testAsync('7. Refunds are reflected correctly in financial analytics', async () => {
      // Refund ₹1,000 (100,000 minor) of the loan payment
      await paymentService.recordRefund(db, loanPaymentId, USER_A, {
        amountMinor: 100000,
        status: 'succeeded',
        paidAt: `${TODAY}T16:00:00Z`,
        notes: 'Overcharge refund',
      });

      const payments = await paymentService.getUserPayments(db, USER_A);
      const occurrences = await itemRepo.getOccurrences(db, USER_A);
      const items = await itemService.getItems(db, USER_A);

      // Loan occurrence outstanding should now be ₹7,000 (700,000 minor)
      const loanOcc = occurrences.find((o) => o.occurrence_id === loanOccId);
      assert.strictEqual(loanOcc.outstanding_balance_minor, 700000);

      const overview = calculateFinancialOverview({
        payments,
        occurrences,
        periodDates: novRange,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      // Total spent:
      // Netflix: 64,900
      // Electricity: 250,000
      // Loan net: 400,000 - 100,000 = 300,000
      // Total = 614,900 = ₹6,149.00
      assert.strictEqual(overview.totalSpentFormatted, '₹6,149.00');

      // Category breakdown for loans should reflect net 300,000 (₹3,000.00)
      const breakdown = calculateSpendingBreakdown({
        payments,
        occurrences,
        items,
        periodDates: novRange,
        primaryCurrency: 'INR',
      });

      const inrGroup = breakdown.find((g) => g.currency === 'INR');
      const loansCat = inrGroup.categories.find((c) => c.key === 'loans');
      assert.ok(loansCat);
      assert.strictEqual(loansCat.amountMinor, 300000);
      assert.strictEqual(loansCat.amountFormatted, '₹3,000.00');
    });

    // -------------------------------------------------------------
    // Requirement 8: Multiple currencies remain strictly separate
    // -------------------------------------------------------------
    await testAsync('8. Multiple currencies remain strictly separate', async () => {
      // Add a USD subscription
      const usdItem = await itemService.createItem(
        db,
        { userId: USER_A, title: 'GitHub Team', type: 'subscription', category: 'subscription' },
        { price_minor: 2100, currency: 'USD', billing_frequency: 'monthly' },
        { frequency: 'monthly', startDate: addDays(TODAY, 3), nominalAmountMinor: 2100, currency: 'USD' }
      );

      const occs = await itemRepo.getOccurrences(db, USER_A);
      const usdOcc = occs.find((o) => o.item_id === usdItem.id);

      // Pay the USD subscription
      await paymentService.recordPayment(db, usdOcc.occurrence_id, USER_A, {
        itemId: usdItem.id,
        amountMinor: 2100,
        currency: 'USD',
        status: 'succeeded',
        paidAt: `${TODAY}T17:00:00Z`,
      });

      const payments = await paymentService.getUserPayments(db, USER_A);
      const occurrences = await itemRepo.getOccurrences(db, USER_A);
      const items = await itemService.getItems(db, USER_A);

      const overview = calculateFinancialOverview({
        payments,
        occurrences,
        periodDates: novRange,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      // Total spent MUST have both currencies separated by ' · '
      assert.ok(overview.totalSpentFormatted.includes('₹6,149.00'));
      assert.ok(overview.totalSpentFormatted.includes('$21.00'));
      assert.ok(!overview.totalSpentFormatted.includes('NaN'));

      const breakdown = calculateSpendingBreakdown({
        payments,
        occurrences,
        items,
        periodDates: novRange,
        primaryCurrency: 'INR',
      });

      assert.strictEqual(breakdown.length, 2);
      const inrGroup = breakdown.find((g) => g.currency === 'INR');
      const usdGroup = breakdown.find((g) => g.currency === 'USD');

      assert.ok(inrGroup);
      assert.ok(usdGroup);
      assert.strictEqual(usdGroup.totalMinor, 2100);
      assert.strictEqual(usdGroup.totalFormatted, '$21.00');
      assert.strictEqual(usdGroup.categories[0].percent, '100%');
    });

    // -------------------------------------------------------------
    // Requirement 9: Monthly comparisons use actual settled payments
    // -------------------------------------------------------------
    await testAsync('9. Monthly comparisons use actual settled payments with equivalent dates', async () => {
      // Add an October settled payment for comparison
      await paymentService.recordPayment(db, null, USER_A, {
        itemId: subItemA.id,
        amountMinor: 64900,
        currency: 'INR',
        status: 'succeeded',
        paidAt: '2026-10-05T12:00:00Z',
      });

      const payments = await paymentService.getUserPayments(db, USER_A);
      const occurrences = await itemRepo.getOccurrences(db, USER_A);

      const comparison = calculateMonthlyComparison({
        payments,
        occurrences,
        targetYear: 2026,
        targetMonth: 11,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      const inrComp = comparison.find((c) => c.currency === 'INR');
      assert.ok(inrComp);
      assert.strictEqual(inrComp.prevMinor, 64900);
      assert.strictEqual(inrComp.currentMinor, 614900);
      assert.strictEqual(inrComp.trendDirection, 'increase');
      assert.ok(inrComp.percentChange > 0);
    });

    // -------------------------------------------------------------
    // Requirement 10: Period selector updates historical metrics correctly
    // -------------------------------------------------------------
    test('10. Period selector accurately bounds October and Previous Month', () => {
      const octRange = getPeriodDateRange('month_2026_10', 'IN', '2026-11-15');
      assert.strictEqual(octRange.start, '2026-10-01');
      assert.strictEqual(octRange.end, '2026-10-31');
      assert.strictEqual(octRange.isHistorical, true);

      const janRange = getPeriodDateRange('month_2026_01', 'IN', '2026-11-15');
      assert.strictEqual(janRange.start, '2026-01-01');
      assert.strictEqual(janRange.end, '2026-01-31');
    });

    // -------------------------------------------------------------
    // Requirement 11: Account switching isolates user data
    // -------------------------------------------------------------
    await testAsync('11. Account switching does not expose another user analytics', async () => {
      // Query for User B (who has no records)
      const paymentsB = await paymentService.getUserPayments(db, USER_B);
      const occurrencesB = await itemRepo.getOccurrences(db, USER_B);

      assert.strictEqual(paymentsB.length, 0);
      assert.strictEqual(occurrencesB.length, 0);

      const overviewB = calculateFinancialOverview({
        payments: paymentsB,
        occurrences: occurrencesB,
        periodDates: novRange,
        primaryCurrency: 'INR',
        today: TODAY,
      });

      assert.strictEqual(overviewB.totalSpentFormatted, '₹0.00');
      assert.strictEqual(overviewB.upcomingDuesFormatted, '₹0.00');
    });

    // -------------------------------------------------------------
    // Requirement 12: Compact Indian Rupee number formatting
    // -------------------------------------------------------------
    test('12. Large INR values format compactly without overflow', () => {
      assert.strictEqual(formatCompactMinorCurrency(9972700, 'INR'), '₹99,727');
      assert.strictEqual(formatCompactMinorCurrency(10000000, 'INR'), '₹1.00L');
      assert.strictEqual(formatCompactMinorCurrency(12900000, 'INR'), '₹1.29L');
      assert.strictEqual(formatCompactMinorCurrency(1250000000, 'INR'), '₹1.25Cr');
    });

    // -------------------------------------------------------------
    // Requirement 13: Zero previous spending handles division by zero safely
    // -------------------------------------------------------------
    test('13. Zero-spending previous period handles division by zero safely', () => {
      const comp = calculateMonthlyComparison({
        payments: [{ id: 'p', item_id: 'i', amount_minor: 50000, currency: 'INR', status: 'succeeded', paid_at: '2026-11-05T00:00:00Z' }],
        occurrences: [],
        targetYear: 2026,
        targetMonth: 11,
        primaryCurrency: 'INR',
        today: '2026-11-15',
      });

      const inr = comp.find((c) => c.currency === 'INR');
      assert.strictEqual(inr.percentChange, 100);
      assert.strictEqual(inr.trendDirection, 'increase');
      assert.ok(!isNaN(inr.percentChange));
      assert.ok(isFinite(inr.percentChange));
    });

    // -------------------------------------------------------------
    // Requirement 14: Recent transactions formatted correctly
    // -------------------------------------------------------------
    await testAsync('14. Recent transactions list latest 5 ledger records accurately', async () => {
      const payments = await paymentService.getUserPayments(db, USER_A);
      const items = await itemService.getItems(db, USER_A);

      const recent = calculateRecentTransactions({
        payments,
        items,
        primaryCurrency: 'INR',
        limit: 5,
      });

      assert.ok(recent.length > 0 && recent.length <= 5);
      // The latest payment is the USD subscription or refund
      assert.strictEqual(recent[0].status, 'succeeded');
      assert.ok(recent.some((t) => t.transactionType === 'refund'));
    });

  } finally {
    db.close();
    if (fs.existsSync(testDbPath)) {
      try { fs.unlinkSync(testDbPath); } catch {}
    }
  }

  console.log('===========================================================');
  console.log(`RESULTS: ${passed} Passed, ${failed} Failed`);
  console.log('===========================================================');
  if (failed > 0) process.exit(1);
}

runTests().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
