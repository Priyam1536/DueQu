// LifeOS Unified Life Item Engine — Insights & Financial Intelligence Service
// Pure, deterministic calculations for the Financial Intelligence Dashboard.
// Covers Financial Overview, Category Breakdown, Monthly Comparison, 30-Day Outlook, and Recent Transactions.

import {
  todayCivil,
  parseCivilDate,
  formatCivilDate,
  getDaysInMonth,
  addDays,
  daysBetween,
} from '../utils/scheduleCalculator.js';
import {
  formatMinorCurrency,
  formatCompactMinorCurrency,
  toMajorUnits,
  getCurrencySymbol,
} from '../utils/currencyRegistry.js';
import { COUNTRIES } from '../utils/countryData.js';

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const CATEGORY_DEFINITIONS = {
  subscriptions: { label: 'Subscriptions', icon: 'repeat-outline', color: '#E96140' },
  bills: { label: 'Bills & Utilities', icon: 'receipt-outline', color: '#10B981' },
  house: { label: 'House & Rent', icon: 'home-outline', color: '#1658F4' },
  loans: { label: 'Loans & EMI', icon: 'wallet-outline', color: '#F59E0B' },
  insurance: { label: 'Insurance', icon: 'shield-checkmark-outline', color: '#8B5CF6' },
  other: { label: 'Other', icon: 'grid-outline', color: '#64748B' },
};

/**
 * Resolves an item's category key to one of our 6 core financial categories.
 */
export function resolveCategoryKey(typeStr, catStr, billTypeStr) {
  const type = (typeStr || '').toLowerCase();
  const cat = (catStr || '').toLowerCase();
  const billType = (billTypeStr || '').toLowerCase();

  if (type === 'subscription' || cat === 'subscription') {
    return 'subscriptions';
  }
  if (type === 'emi' || type === 'loan' || billType === 'loan' || billType === 'emi') {
    return 'loans';
  }
  if (billType === 'rent' || billType === 'mortgage' || cat === 'house' || cat === 'housing') {
    return 'house';
  }
  if (type === 'insurance' || cat === 'insurance') {
    return 'insurance';
  }
  if (type === 'bill' || cat === 'bill') {
    return 'bills';
  }
  return 'other';
}

/**
 * Computes exact start and end dates and display titles for a selected analytics period.
 */
export function getPeriodDateRange(periodKey, accountRegion = 'IN', referenceDate = todayCivil()) {
  const today = parseCivilDate(referenceDate);
  const y = today.year;
  const m = today.month; // 1-12

  let start = referenceDate;
  let end = referenceDate;
  let displayTitle = 'THIS MONTH';
  let isHistorical = false;
  let targetYear = y;
  let targetMonth = m;
  let isSingleMonth = true;

  if (periodKey.startsWith('month_')) {
    const parts = periodKey.split('_');
    const py = parseInt(parts[1], 10);
    const pm = parseInt(parts[2], 10);
    const daysInMonth = getDaysInMonth(py, pm);
    start = formatCivilDate(py, pm, 1);
    end = formatCivilDate(py, pm, daysInMonth);
    displayTitle = `${MONTH_NAMES[pm - 1].toUpperCase()} ${py}`;
    isHistorical = end < referenceDate;
    targetYear = py;
    targetMonth = pm;
    isSingleMonth = true;
  } else if (periodKey === 'this_month') {
    const daysInMonth = getDaysInMonth(y, m);
    start = formatCivilDate(y, m, 1);
    end = formatCivilDate(y, m, daysInMonth);
    displayTitle = `${MONTH_NAMES[m - 1].toUpperCase()} ${y}`;
    isHistorical = false;
    targetYear = y;
    targetMonth = m;
    isSingleMonth = true;
  } else if (periodKey === 'prev_month') {
    const prevY = m === 1 ? y - 1 : y;
    const prevM = m === 1 ? 12 : m - 1;
    const daysInMonth = getDaysInMonth(prevY, prevM);
    start = formatCivilDate(prevY, prevM, 1);
    end = formatCivilDate(prevY, prevM, daysInMonth);
    displayTitle = `${MONTH_NAMES[prevM - 1].toUpperCase()} ${prevY}`;
    isHistorical = true;
    targetYear = prevY;
    targetMonth = prevM;
    isSingleMonth = true;
  } else if (periodKey === 'last_3_months') {
    let startM = m - 2;
    let startY = y;
    if (startM < 1) {
      startM += 12;
      startY -= 1;
    }
    const daysInCurrentMonth = getDaysInMonth(y, m);
    start = formatCivilDate(startY, startM, 1);
    end = formatCivilDate(y, m, daysInCurrentMonth);
    displayTitle = 'LAST 3 MONTHS';
    isHistorical = false;
    targetYear = y;
    targetMonth = m;
    isSingleMonth = false;
  } else if (periodKey === 'last_6_months') {
    let startM = m - 5;
    let startY = y;
    if (startM < 1) {
      startM += 12;
      startY -= 1;
    }
    const daysInCurrentMonth = getDaysInMonth(y, m);
    start = formatCivilDate(startY, startM, 1);
    end = formatCivilDate(y, m, daysInCurrentMonth);
    displayTitle = 'LAST 6 MONTHS';
    isHistorical = false;
    targetYear = y;
    targetMonth = m;
    isSingleMonth = false;
  } else if (periodKey === 'last_12_months') {
    const daysInCurrentMonth = getDaysInMonth(y, m);
    start = formatCivilDate(y - 1, m, 1);
    end = formatCivilDate(y, m, daysInCurrentMonth);
    displayTitle = 'LAST 12 MONTHS';
    isHistorical = false;
    targetYear = y;
    targetMonth = m;
    isSingleMonth = false;
  } else if (periodKey === 'financial_year') {
    if (accountRegion === 'IN') {
      const fyStartYear = m >= 4 ? y : y - 1;
      start = formatCivilDate(fyStartYear, 4, 1);
      end = formatCivilDate(fyStartYear + 1, 3, 31);
      displayTitle = `FY ${fyStartYear}–${String(fyStartYear + 1).slice(2)}`;
    } else {
      start = formatCivilDate(y, 1, 1);
      end = formatCivilDate(y, 12, 31);
      displayTitle = `FY ${y}`;
    }
    isHistorical = false;
    targetYear = y;
    targetMonth = m;
    isSingleMonth = false;
  }

  return { start, end, displayTitle, isHistorical, targetYear, targetMonth, isSingleMonth };
}

/**
 * Section 1 — Financial Overview Metrics:
 * A. Total Spent (actual succeeded payments - refunds in selected period)
 * B. Upcoming Dues (actual unpaid obligations scheduled within next 30 days)
 * C. Payments Completed (number of settled occurrences/payments in period)
 * D. Payments Remaining (number of unpaid scheduled obligations remaining in period)
 */
export function calculateFinancialOverview({
  payments = [],
  occurrences = [],
  periodDates,
  primaryCurrency = 'INR',
  today = todayCivil(),
}) {
  const { start, end } = periodDates;

  // 1. Total Spent: Sum succeeded payments minus succeeded refunds within selected period
  const spentByCurrency = {};
  let totalPaymentsCompleted = 0;

  for (const p of payments) {
    if (p.is_deleted || p.status !== 'succeeded') continue;
    const pDate = (p.paid_at || p.created_at || '').slice(0, 10);
    if (pDate >= start && pDate <= end) {
      const curr = (p.currency || primaryCurrency).toUpperCase();
      if (!spentByCurrency[curr]) spentByCurrency[curr] = 0;

      if (p.transaction_type === 'refund') {
        spentByCurrency[curr] -= p.amount_minor;
      } else {
        spentByCurrency[curr] += p.amount_minor;
        totalPaymentsCompleted += 1;
      }
    }
  }

  // Fallback: If no payments table records exist yet (e.g. legacy/mocked occurrences in SQLite),
  // derive from settled occurrences within period
  if (Object.keys(spentByCurrency).length === 0) {
    for (const occ of occurrences) {
      if (occ.is_deleted) continue;
      if (occ.due_date >= start && occ.due_date <= end) {
        const settledMinor = (occ.net_paid_minor ?? occ.settled_amount_minor ?? 0);
        if (settledMinor > 0) {
          const curr = (occ.currency || primaryCurrency).toUpperCase();
          spentByCurrency[curr] = (spentByCurrency[curr] || 0) + settledMinor;
          totalPaymentsCompleted += 1;
        }
      }
    }
  }

  // Format Total Spent
  const spentEntries = Object.entries(spentByCurrency);
  let totalSpentFormatted = '';
  let totalSpentCompact = '';

  if (spentEntries.length === 0) {
    totalSpentFormatted = formatMinorCurrency(0, primaryCurrency);
    totalSpentCompact = formatCompactMinorCurrency(0, primaryCurrency);
  } else {
    totalSpentFormatted = spentEntries
      .map(([c, amt]) => formatMinorCurrency(Math.max(0, amt), c))
      .join(' · ');
    totalSpentCompact = spentEntries
      .map(([c, amt]) => formatCompactMinorCurrency(Math.max(0, amt), c))
      .join(' · ');
  }

  // 2. Upcoming Dues: Next 30 days from today (always forward-looking)
  const end30 = addDays(today, 30);
  const upcomingByCurrency = {};
  let upcomingCount = 0;
  let overdueCount = 0;
  const overdueByCurrency = {};

  for (const occ of occurrences) {
    if (occ.is_deleted || occ.lifecycle_status !== 'open') continue;
    if (occ.settlement_status === 'paid' || occ.settlement_status === 'overpaid') continue;

    const outstanding = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
    if (outstanding <= 0) continue;

    const curr = (occ.currency || primaryCurrency).toUpperCase();

    // Check if within next 30 days
    if (occ.due_date >= today && occ.due_date <= end30) {
      upcomingByCurrency[curr] = (upcomingByCurrency[curr] || 0) + outstanding;
      upcomingCount += 1;
    }

    // Check if overdue (< today)
    if (occ.due_date < today) {
      overdueByCurrency[curr] = (overdueByCurrency[curr] || 0) + outstanding;
      overdueCount += 1;
    }
  }

  const upcomingEntries = Object.entries(upcomingByCurrency);
  let upcomingDuesFormatted = '';
  let upcomingDuesCompact = '';

  if (upcomingEntries.length === 0) {
    upcomingDuesFormatted = formatMinorCurrency(0, primaryCurrency);
    upcomingDuesCompact = formatCompactMinorCurrency(0, primaryCurrency);
  } else {
    upcomingDuesFormatted = upcomingEntries
      .map(([c, amt]) => formatMinorCurrency(amt, c))
      .join(' · ');
    upcomingDuesCompact = upcomingEntries
      .map(([c, amt]) => formatCompactMinorCurrency(amt, c))
      .join(' · ');
  }

  // 3. Payments Completed in period
  // Count distinct paid occurrences in period if occurrences available, or payment transactions
  let completedOccurrencesCount = 0;
  for (const occ of occurrences) {
    if (occ.due_date >= start && occ.due_date <= end) {
      if (occ.settlement_status === 'paid' || occ.settlement_status === 'overpaid') {
        completedOccurrencesCount += 1;
      }
    }
  }
  const finalPaymentsCompleted = Math.max(totalPaymentsCompleted, completedOccurrencesCount);

  // 4. Payments Remaining: Unpaid scheduled obligations in selected period
  let paymentsRemainingCount = 0;
  for (const occ of occurrences) {
    if (occ.is_deleted || occ.lifecycle_status !== 'open') continue;
    if (occ.settlement_status === 'paid' || occ.settlement_status === 'overpaid') continue;
    if (occ.due_date >= start && occ.due_date <= end) {
      paymentsRemainingCount += 1;
    }
  }

  return {
    totalSpentFormatted,
    totalSpentCompact,
    spentByCurrency,
    upcomingDuesFormatted,
    upcomingDuesCompact,
    upcomingByCurrency,
    upcomingCount,
    overdueCount,
    overdueByCurrency,
    paymentsCompletedCount: finalPaymentsCompleted,
    paymentsRemainingCount,
  };
}

/**
 * Section 2 — Spending Breakdown:
 * Category-wise actual spending, grouped strictly by currency.
 * Never combines currencies or calculates cross-currency percentages.
 */
export function calculateSpendingBreakdown({
  payments = [],
  occurrences = [],
  items = [],
  periodDates,
  primaryCurrency = 'INR',
}) {
  const { start, end } = periodDates;
  const dataByCurr = {};

  const processCategorySpend = (minor, isRefund, curr, typeStr, catStr, billTypeStr) => {
    if (!minor || minor <= 0) return;
    const c = (curr || primaryCurrency).toUpperCase();
    if (!dataByCurr[c]) {
      dataByCurr[c] = {
        currency: c,
        totalMinor: 0,
        categories: {
          subscriptions: 0,
          bills: 0,
          house: 0,
          loans: 0,
          insurance: 0,
          other: 0,
        },
      };
    }

    const catKey = resolveCategoryKey(typeStr, catStr, billTypeStr);
    if (isRefund) {
      dataByCurr[c].categories[catKey] -= minor;
      dataByCurr[c].totalMinor -= minor;
    } else {
      dataByCurr[c].categories[catKey] += minor;
      dataByCurr[c].totalMinor += minor;
    }
  };

  // 1. Process from succeeded payments in period
  let paymentRecordsProcessed = 0;
  for (const p of payments) {
    if (p.is_deleted || p.status !== 'succeeded') continue;
    const pDate = (p.paid_at || p.created_at || '').slice(0, 10);
    if (pDate >= start && pDate <= end) {
      const parent = (items || []).find((it) => it.id === p.item_id);
      const curr = p.currency || parent?.currency || primaryCurrency;
      const isRefund = p.transaction_type === 'refund';
      processCategorySpend(
        p.amount_minor,
        isRefund,
        curr,
        p.item_type || parent?.type,
        p.item_category || parent?.category,
        parent?.details?.bill_type
      );
      paymentRecordsProcessed += 1;
    }
  }

  // 2. Fallback: if no payment rows processed, derive from settled occurrences in period
  if (paymentRecordsProcessed === 0) {
    for (const occ of occurrences) {
      if (occ.is_deleted) continue;
      if (occ.due_date >= start && occ.due_date <= end) {
        const settledMinor = (occ.net_paid_minor ?? occ.settled_amount_minor ?? 0);
        if (settledMinor > 0) {
          const parent = (items || []).find((it) => it.id === occ.item_id);
          const curr = occ.currency || parent?.currency || primaryCurrency;
          processCategorySpend(
            settledMinor,
            false,
            curr,
            occ.item_type || parent?.type,
            parent?.category,
            parent?.details?.bill_type
          );
        }
      }
    }
  }

  return Object.values(dataByCurr).map((group) => {
    const matchCountry = COUNTRIES.find((c) => c.currency === group.currency);
    const currencyLabel = matchCountry
      ? `${matchCountry.flag}  ${group.currency} — ${matchCountry.currencyName}`
      : `${group.currency}`;

    const safeTotalMinor = Math.max(0, group.totalMinor);
    const catRows = Object.entries(group.categories)
      .filter(([_, amt]) => amt > 0)
      .map(([key, amt]) => {
        const def = CATEGORY_DEFINITIONS[key] || CATEGORY_DEFINITIONS.other;
        const safeAmt = Math.max(0, amt);
        const pct = safeTotalMinor > 0 ? Math.round((safeAmt / safeTotalMinor) * 100) : 0;
        return {
          key,
          label: def.label,
          icon: def.icon,
          color: def.color,
          amountMinor: safeAmt,
          amountFormatted: formatMinorCurrency(safeAmt, group.currency),
          amountCompact: formatCompactMinorCurrency(safeAmt, group.currency),
          percent: `${pct}%`,
          progressRatio: safeTotalMinor > 0 ? safeAmt / safeTotalMinor : 0,
        };
      })
      .sort((a, b) => b.amountMinor - a.amountMinor);

    return {
      currency: group.currency,
      currencyLabel,
      totalMinor: safeTotalMinor,
      totalFormatted: formatMinorCurrency(safeTotalMinor, group.currency),
      totalCompact: formatCompactMinorCurrency(safeTotalMinor, group.currency),
      categories: catRows,
    };
  });
}

/**
 * Section 3 — Monthly Comparison:
 * Compares actual settled payments between target month and previous month.
 * Automatically aligns equivalent completed date ranges when current month is incomplete.
 * Handles zero-spending previous periods safely (0 / division-by-zero handled).
 */
export function calculateMonthlyComparison({
  payments = [],
  occurrences = [],
  targetYear,
  targetMonth,
  primaryCurrency = 'INR',
  today = todayCivil(),
}) {
  const todayParsed = parseCivilDate(today);
  const isRunningCurrentMonth = (targetYear === todayParsed.year && targetMonth === todayParsed.month);

  // Previous month calculation
  const prevYear = targetMonth === 1 ? targetYear - 1 : targetYear;
  const prevMonth = targetMonth === 1 ? 12 : targetMonth - 1;

  let currentStart, currentEnd, prevStart, prevEnd;
  let rangeCaption = '';

  if (isRunningCurrentMonth) {
    const currentDay = todayParsed.day;
    currentStart = formatCivilDate(targetYear, targetMonth, 1);
    currentEnd = formatCivilDate(targetYear, targetMonth, currentDay);

    const daysInPrev = getDaysInMonth(prevYear, prevMonth);
    const prevDayLimit = Math.min(currentDay, daysInPrev);
    prevStart = formatCivilDate(prevYear, prevMonth, 1);
    prevEnd = formatCivilDate(prevYear, prevMonth, prevDayLimit);

    rangeCaption = `Comparing Day 1–${currentDay} of both months`;
  } else {
    const daysInTarget = getDaysInMonth(targetYear, targetMonth);
    const daysInPrev = getDaysInMonth(prevYear, prevMonth);
    currentStart = formatCivilDate(targetYear, targetMonth, 1);
    currentEnd = formatCivilDate(targetYear, targetMonth, daysInTarget);
    prevStart = formatCivilDate(prevYear, prevMonth, 1);
    prevEnd = formatCivilDate(prevYear, prevMonth, daysInPrev);

    rangeCaption = 'Full month comparison';
  }

  // Calculate net spend in both ranges per currency
  const currentSpent = {};
  const prevSpent = {};

  const processRecord = (dateStr, amountMinor, isRefund, curr) => {
    const c = (curr || primaryCurrency).toUpperCase();
    const effectiveAmt = isRefund ? -amountMinor : amountMinor;

    if (dateStr >= currentStart && dateStr <= currentEnd) {
      currentSpent[c] = (currentSpent[c] || 0) + effectiveAmt;
    }
    if (dateStr >= prevStart && dateStr <= prevEnd) {
      prevSpent[c] = (prevSpent[c] || 0) + effectiveAmt;
    }
  };

  // From payments ledger
  for (const p of payments) {
    if (p.is_deleted || p.status !== 'succeeded') continue;
    const pDate = (p.paid_at || p.created_at || '').slice(0, 10);
    processRecord(pDate, p.amount_minor, p.transaction_type === 'refund', p.currency);
  }

  // Fallback from occurrences if no payments table records exist
  if (Object.keys(currentSpent).length === 0 && Object.keys(prevSpent).length === 0) {
    for (const occ of occurrences) {
      if (occ.is_deleted) continue;
      const netPaid = (occ.net_paid_minor ?? occ.settled_amount_minor ?? 0);
      if (netPaid > 0) {
        processRecord(occ.due_date, netPaid, false, occ.currency);
      }
    }
  }

  // Collect all currencies present
  const allCurrs = Array.from(new Set([...Object.keys(currentSpent), ...Object.keys(prevSpent)]));
  if (allCurrs.length === 0) {
    allCurrs.push(primaryCurrency);
  }

  return allCurrs.map((curr) => {
    const currentMinor = Math.max(0, currentSpent[curr] || 0);
    const prevMinor = Math.max(0, prevSpent[curr] || 0);
    const absDiffMinor = Math.abs(currentMinor - prevMinor);

    let percentChange = 0;
    let trendDirection = 'same'; // 'increase' | 'decrease' | 'same'

    if (prevMinor === 0) {
      if (currentMinor === 0) {
        percentChange = 0;
        trendDirection = 'same';
      } else {
        percentChange = 100;
        trendDirection = 'increase';
      }
    } else {
      percentChange = Math.round(((currentMinor - prevMinor) / prevMinor) * 1000) / 10;
      if (percentChange > 0) trendDirection = 'increase';
      else if (percentChange < 0) trendDirection = 'decrease';
      else trendDirection = 'same';
    }

    const maxSpend = Math.max(currentMinor, prevMinor, 1);
    const currentRatio = currentMinor > 0 ? currentMinor / maxSpend : 0;
    const prevRatio = prevMinor > 0 ? prevMinor / maxSpend : 0;

    let trendBadgeText = 'No change';
    if (trendDirection === 'increase') {
      trendBadgeText = prevMinor === 0 ? '+100% (New spend)' : `+${percentChange}% (↑ ${formatMinorCurrency(absDiffMinor, curr)})`;
    } else if (trendDirection === 'decrease') {
      trendBadgeText = `${percentChange}% (↓ ${formatMinorCurrency(absDiffMinor, curr)})`;
    }

    return {
      currency: curr,
      currentMonthLabel: `${MONTH_NAMES[targetMonth - 1]} ${targetYear}`,
      prevMonthLabel: `${MONTH_NAMES[prevMonth - 1]} ${prevYear}`,
      rangeCaption,
      currentMinor,
      prevMinor,
      absDiffMinor,
      percentChange,
      trendDirection,
      trendBadgeText,
      currentFormatted: formatMinorCurrency(currentMinor, curr),
      currentCompact: formatCompactMinorCurrency(currentMinor, curr),
      prevFormatted: formatMinorCurrency(prevMinor, curr),
      prevCompact: formatCompactMinorCurrency(prevMinor, curr),
      diffFormatted: formatMinorCurrency(absDiffMinor, curr),
      diffCompact: formatCompactMinorCurrency(absDiffMinor, curr),
      currentBarRatio: currentRatio,
      prevBarRatio: prevRatio,
    };
  });
}

/**
 * Section 4 — 30-Day Outlook:
 * Upcoming unpaid obligations scheduled in the next 30 days.
 * Excludes completed/paid occurrences. Includes overdue items with distinct status.
 */
export function calculate30DayOutlook({
  occurrences = [],
  items = [],
  primaryCurrency = 'INR',
  today = todayCivil(),
  limit = 5,
}) {
  const end30 = addDays(today, 30);

  // Filter open, unpaid occurrences scheduled in [today, end30] or overdue (< today)
  const unpaidList = occurrences.filter((occ) => {
    if (occ.is_deleted || occ.lifecycle_status !== 'open') return false;
    if (occ.settlement_status === 'paid' || occ.settlement_status === 'overpaid') return false;
    const outstanding = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
    return outstanding > 0 && occ.due_date <= end30;
  });

  // Sort strictly chronologically (overdue first, then earliest due)
  unpaidList.sort((a, b) => a.due_date.localeCompare(b.due_date));

  const totalUpcomingByCurr = {};
  let upcomingCount = 0;
  let overdueCount = 0;

  for (const occ of unpaidList) {
    const minor = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
    const c = (occ.currency || primaryCurrency).toUpperCase();
    totalUpcomingByCurr[c] = (totalUpcomingByCurr[c] || 0) + minor;
    upcomingCount += 1;
    if (occ.due_date < today) {
      overdueCount += 1;
    }
  }

  const entries = Object.entries(totalUpcomingByCurr);
  const totalUpcomingFormatted = entries.length === 0
    ? formatMinorCurrency(0, primaryCurrency)
    : entries.map(([c, amt]) => formatMinorCurrency(amt, c)).join(' · ');
  const totalUpcomingCompact = entries.length === 0
    ? formatCompactMinorCurrency(0, primaryCurrency)
    : entries.map(([c, amt]) => formatCompactMinorCurrency(amt, c)).join(' · ');

  // Take next 5 scheduled items
  const scheduledItems = unpaidList.slice(0, limit).map((occ) => {
    const parent = (items || []).find((it) => it.id === occ.item_id);
    const title = occ.item_title || parent?.title || 'Scheduled Item';
    const minor = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
    const curr = (occ.currency || parent?.currency || primaryCurrency).toUpperCase();

    const diff = daysBetween(today, occ.due_date);
    let dueText = '';
    let status = 'DUE';

    if (diff < 0) {
      dueText = `Overdue by ${Math.abs(diff)}d`;
      status = 'OVERDUE';
    } else if (diff === 0) {
      dueText = 'Due today';
      status = 'DUE';
    } else if (diff === 1) {
      dueText = 'Due tomorrow';
      status = 'DUE';
    } else if (diff <= 7) {
      dueText = `Due in ${diff} days`;
      status = 'DUE';
    } else {
      const p = parseCivilDate(occ.due_date);
      dueText = `Due ${MONTH_NAMES[p.month - 1].slice(0, 3)} ${p.day}`;
      status = 'DUE';
    }

    if (occ.settlement_status === 'partially_paid') {
      status = 'PARTIAL';
    }

    const catKey = resolveCategoryKey(occ.item_type || parent?.type, parent?.category, parent?.details?.bill_type);
    const catDef = CATEGORY_DEFINITIONS[catKey] || CATEGORY_DEFINITIONS.other;

    return {
      id: occ.occurrence_id || occ.id || `${occ.item_id}_${occ.due_date}`,
      occurrenceId: occ.occurrence_id || occ.id,
      itemId: occ.item_id,
      title,
      dueDate: occ.due_date,
      dueText,
      amountMinor: minor,
      amountFormatted: formatMinorCurrency(minor, curr),
      amountCompact: formatCompactMinorCurrency(minor, curr),
      currency: curr,
      status,
      categoryKey: catKey,
      iconName: catDef.icon,
      categoryColor: catDef.color,
      item: parent,
    };
  });

  return {
    totalUpcomingFormatted,
    totalUpcomingCompact,
    upcomingCount,
    overdueCount,
    scheduledItems,
  };
}

/**
 * Section 5 — Recent Transactions:
 * Latest 5 actual ledger transactions from SQLite `payments`.
 */
export function calculateRecentTransactions({
  payments = [],
  items = [],
  primaryCurrency = 'INR',
  limit = 5,
}) {
  const validPayments = payments
    .filter((p) => !p.is_deleted)
    .sort((a, b) => {
      const dateA = a.paid_at || a.created_at || '';
      const dateB = b.paid_at || b.created_at || '';
      return dateB.localeCompare(dateA);
    })
    .slice(0, limit);

  return validPayments.map((p) => {
    const parent = (items || []).find((it) => it.id === p.item_id);
    const title = p.item_title || parent?.title || 'Payment';
    const curr = (p.currency || parent?.currency || primaryCurrency).toUpperCase();

    const dateStr = (p.paid_at || p.created_at || '').slice(0, 10);
    let dateFormatted = dateStr;
    if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      const parsed = parseCivilDate(dateStr);
      dateFormatted = `${MONTH_NAMES[parsed.month - 1].slice(0, 3)} ${parsed.day}, ${parsed.year}`;
    }

    const catKey = resolveCategoryKey(p.item_type || parent?.type, p.item_category || parent?.category, parent?.details?.bill_type);
    const catDef = CATEGORY_DEFINITIONS[catKey] || CATEGORY_DEFINITIONS.other;

    const isRefund = p.transaction_type === 'refund';

    return {
      id: p.id,
      itemId: p.item_id,
      title,
      currency: curr,
      amountMinor: p.amount_minor,
      amountFormatted: `${isRefund ? '+' : '-'}${formatMinorCurrency(p.amount_minor, curr)}`,
      amountCompact: `${isRefund ? '+' : '-'}${formatCompactMinorCurrency(p.amount_minor, curr)}`,
      status: p.status,
      transactionType: p.transaction_type,
      paidAt: p.paid_at || p.created_at,
      dateFormatted,
      categoryKey: catKey,
      categoryLabel: catDef.label,
      iconName: isRefund ? 'arrow-undo-outline' : catDef.icon,
      color: isRefund ? '#10B981' : catDef.color,
      item: parent,
    };
  });
}
