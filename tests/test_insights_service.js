// Test suite for LifeOS Insights Service & Calculations

import assert from 'assert';
import {
  getPeriodDateRange,
  calculateFinancialOverview,
  calculateSpendingBreakdown,
  calculateMonthlyComparison,
  calculate30DayOutlook,
  calculateRecentTransactions,
  resolveCategoryKey,
} from '../services/insightsService.js';

console.log('--- Testing Insights Service ---');

// 1. Period Date Range Calculation
const nov2026Range = getPeriodDateRange('this_month', 'IN', '2026-11-15');
assert.strictEqual(nov2026Range.start, '2026-11-01');
assert.strictEqual(nov2026Range.end, '2026-11-30');
assert.strictEqual(nov2026Range.displayTitle, 'NOVEMBER 2026');
assert.strictEqual(nov2026Range.isHistorical, false);

const prevMonthRange = getPeriodDateRange('prev_month', 'IN', '2026-11-15');
assert.strictEqual(prevMonthRange.start, '2026-10-01');
assert.strictEqual(prevMonthRange.end, '2026-10-31');
assert.strictEqual(prevMonthRange.displayTitle, 'OCTOBER 2026');
assert.strictEqual(prevMonthRange.isHistorical, true);

const explicitOct = getPeriodDateRange('month_2026_10', 'IN', '2026-11-15');
assert.strictEqual(explicitOct.start, '2026-10-01');
assert.strictEqual(explicitOct.end, '2026-10-31');

console.log('✓ Period Date Range Passed');

// 2. Financial Overview Calculation
// Test empty state
const emptyOverview = calculateFinancialOverview({
  payments: [],
  occurrences: [],
  periodDates: nov2026Range,
  primaryCurrency: 'INR',
  today: '2026-11-15',
});
assert.strictEqual(emptyOverview.totalSpentFormatted, '₹0.00');
assert.strictEqual(emptyOverview.upcomingDuesFormatted, '₹0.00');
assert.strictEqual(emptyOverview.paymentsCompletedCount, 0);
assert.strictEqual(emptyOverview.paymentsRemainingCount, 0);

console.log('✓ Empty State Overview Passed');

// Test with payments, refunds, and unpaid occurrences
const testPayments = [
  { id: 'p1', item_id: 'i1', amount_minor: 500000, currency: 'INR', transaction_type: 'payment', status: 'succeeded', paid_at: '2026-11-05T10:00:00Z' },
  { id: 'p2', item_id: 'i1', amount_minor: 100000, currency: 'INR', transaction_type: 'refund', status: 'succeeded', paid_at: '2026-11-08T10:00:00Z' },
  { id: 'p3', item_id: 'i2', amount_minor: 2500, currency: 'USD', transaction_type: 'payment', status: 'succeeded', paid_at: '2026-11-10T10:00:00Z' },
  // Payment in October (should not be in November overview)
  { id: 'p4', item_id: 'i3', amount_minor: 300000, currency: 'INR', transaction_type: 'payment', status: 'succeeded', paid_at: '2026-10-15T10:00:00Z' },
];

const testOccurrences = [
  // Unpaid within next 30 days (Nov 20)
  { id: 'o1', item_id: 'i1', due_date: '2026-11-20', lifecycle_status: 'open', settlement_status: 'unpaid', nominal_amount_minor: 150000, outstanding_balance_minor: 150000, currency: 'INR' },
  // Paid in November
  { id: 'o2', item_id: 'i2', due_date: '2026-11-10', lifecycle_status: 'completed', settlement_status: 'paid', nominal_amount_minor: 2500, outstanding_balance_minor: 0, currency: 'USD' },
  // Overdue (Nov 10, unpaid)
  { id: 'o3', item_id: 'i4', due_date: '2026-11-10', lifecycle_status: 'open', settlement_status: 'unpaid', nominal_amount_minor: 50000, outstanding_balance_minor: 50000, currency: 'INR' },
];

const overview = calculateFinancialOverview({
  payments: testPayments,
  occurrences: testOccurrences,
  periodDates: nov2026Range,
  primaryCurrency: 'INR',
  today: '2026-11-15',
});

// Succeeded payments in Nov: INR: 5000 - 1000 = 4000 (400,000 minor = ₹4,000.00); USD: 2500 minor = $25.00
assert.ok(overview.totalSpentFormatted.includes('₹4,000.00'));
assert.ok(overview.totalSpentFormatted.includes('$25.00'));
// Upcoming in next 30 days: o1 (₹1,500.00)
assert.ok(overview.upcomingDuesFormatted.includes('₹1,500.00'));
// Overdue: o3 (₹500.00)
assert.strictEqual(overview.overdueCount, 1);
assert.strictEqual(overview.overdueByCurrency['INR'], 50000);
// Payments remaining in Nov: o1 (o3 is overdue but in Nov, so o1 and o3)
assert.strictEqual(overview.paymentsRemainingCount, 2);

console.log('✓ Multi-Currency & Refund Ledger Overview Passed');

// 3. Category Breakdown Calculation
const testItems = [
  { id: 'i1', title: 'Netflix', type: 'subscription', category: 'subscription', currency: 'INR' },
  { id: 'i2', title: 'AWS Cloud', type: 'bill', category: 'bill', currency: 'USD' },
  { id: 'i3', title: 'House Rent', type: 'bill', details: { bill_type: 'rent' }, currency: 'INR' },
];

const breakdown = calculateSpendingBreakdown({
  payments: testPayments,
  occurrences: testOccurrences,
  items: testItems,
  periodDates: nov2026Range,
  primaryCurrency: 'INR',
});

// Breakdown should have 2 currency groups: INR and USD
assert.strictEqual(breakdown.length, 2);
const inrGroup = breakdown.find((g) => g.currency === 'INR');
const usdGroup = breakdown.find((g) => g.currency === 'USD');

assert.ok(inrGroup);
assert.ok(usdGroup);
assert.strictEqual(inrGroup.totalMinor, 400000);
assert.strictEqual(inrGroup.categories[0].key, 'subscriptions');
assert.strictEqual(inrGroup.categories[0].percent, '100%');
assert.strictEqual(usdGroup.totalMinor, 2500);
assert.strictEqual(usdGroup.categories[0].key, 'bills');
assert.strictEqual(usdGroup.categories[0].percent, '100%');

console.log('✓ Spending Breakdown Grouped by Currency Passed');

// 4. Monthly Comparison Calculation
const monthlyComp = calculateMonthlyComparison({
  payments: testPayments,
  occurrences: testOccurrences,
  targetYear: 2026,
  targetMonth: 11,
  primaryCurrency: 'INR',
  today: '2026-11-15',
});

const inrComp = monthlyComp.find((c) => c.currency === 'INR');
assert.ok(inrComp);
// November Day 1-15: p1 (5000) - p2 (1000) = 4000 (400,000 minor)
// October Day 1-15: p4 (300,000 minor)
assert.strictEqual(inrComp.currentMinor, 400000);
assert.strictEqual(inrComp.prevMinor, 300000);
assert.strictEqual(inrComp.absDiffMinor, 100000);
assert.strictEqual(inrComp.trendDirection, 'increase');
assert.strictEqual(inrComp.percentChange, 33.3);

// Test zero previous spending
const zeroComp = calculateMonthlyComparison({
  payments: [{ id: 'px', item_id: 'i1', amount_minor: 10000, currency: 'INR', transaction_type: 'payment', status: 'succeeded', paid_at: '2026-11-05T10:00:00Z' }],
  occurrences: [],
  targetYear: 2026,
  targetMonth: 11,
  primaryCurrency: 'INR',
  today: '2026-11-15',
});
const inrZero = zeroComp.find((c) => c.currency === 'INR');
assert.strictEqual(inrZero.percentChange, 100);
assert.strictEqual(inrZero.trendDirection, 'increase');

console.log('✓ Monthly Comparison with Equivalent Date Ranges Passed');

// 5. 30-Day Outlook Calculation
const outlook = calculate30DayOutlook({
  occurrences: testOccurrences,
  items: testItems,
  primaryCurrency: 'INR',
  today: '2026-11-15',
  limit: 5,
});

assert.strictEqual(outlook.upcomingCount, 2); // o1 and o3 (o2 is paid)
assert.strictEqual(outlook.overdueCount, 1); // o3
assert.strictEqual(outlook.scheduledItems.length, 2);
assert.strictEqual(outlook.scheduledItems[0].status, 'OVERDUE');
assert.strictEqual(outlook.scheduledItems[1].status, 'DUE');

console.log('✓ 30-Day Outlook Passed');

// 6. Recent Transactions Calculation
const recentTx = calculateRecentTransactions({
  payments: testPayments,
  items: testItems,
  limit: 5,
});

assert.strictEqual(recentTx.length, 4);
assert.strictEqual(recentTx[0].id, 'p3'); // Nov 10 (most recent)
assert.strictEqual(recentTx[1].id, 'p2'); // Nov 8 (refund)
assert.strictEqual(recentTx[1].transactionType, 'refund');
assert.strictEqual(recentTx[1].amountFormatted, '+₹1,000.00');

console.log('✓ Recent Transactions Passed');
console.log('ALL INSIGHTS SERVICE TESTS PASSED!');
