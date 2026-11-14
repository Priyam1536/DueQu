// LifeOS Unified Life Item Engine — Deterministic Schedule & Recurrence Calculator
// Handles civil date math, anchor day preservation, leap years, and occurrence generation.

import { getDaysInMonth, isValidCivilDate } from '../models/schemas.js';

export { getDaysInMonth, isValidCivilDate };

/**
 * Returns today's civil date as YYYY-MM-DD using local time parts.
 */
export function todayCivil() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Parses a civil YYYY-MM-DD string into numeric { year, month, day }.
 */
export function parseCivilDate(dateStr) {
  if (!isValidCivilDate(dateStr)) {
    throw new Error(`[ScheduleCalculator] Invalid civil date: "${dateStr}"`);
  }
  const [y, m, d] = dateStr.trim().split('-').map(Number);
  return { year: y, month: m, day: d };
}

/**
 * Formats numeric { year, month, day } into standard civil YYYY-MM-DD string.
 */
export function formatCivilDate(year, month, day) {
  const y = String(year).padStart(4, '0');
  const m = String(month).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Adds an integer number of days to a civil date string.
 */
export function addDays(dateStr, days) {
  const { year, month, day } = parseCivilDate(dateStr);
  // Civil date arithmetic via Date UTC midday to avoid DST/midnight offsets
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  utcDate.setUTCDate(utcDate.getUTCDate() + days);
  return formatCivilDate(
    utcDate.getUTCFullYear(),
    utcDate.getUTCMonth() + 1,
    utcDate.getUTCDate()
  );
}

/**
 * Compares two civil date strings.
 * Returns -1 if a < b, 0 if a === b, 1 if a > b.
 */
export function compareCivilDates(a, b) {
  if (a < b) return -1;
  if (a > b) return 1;
  return 0;
}

/**
 * Calculates the difference in days between two civil dates (b - a).
 */
export function daysBetween(dateStrA, dateStrB) {
  const pA = parseCivilDate(dateStrA);
  const pB = parseCivilDate(dateStrB);
  const utcA = Date.UTC(pA.year, pA.month - 1, pA.day);
  const utcB = Date.UTC(pB.year, pB.month - 1, pB.day);
  return Math.round((utcB - utcA) / (1000 * 60 * 60 * 24));
}

/**
 * Computes step in months based on frequency and interval count.
 */
export function getFrequencyMonthStep(frequency, intervalCount = 1) {
  const count = Math.max(1, intervalCount || 1);
  switch (frequency) {
    case 'monthly':
      return 1 * count;
    case 'quarterly':
      return 3 * count;
    case 'yearly':
      return 12 * count;
    default:
      return 0;
  }
}

/**
 * Deterministically computes the next due date following `currentDueDate`,
 * strictly preserving the original schedule anchor day across variable-length months.
 *
 * Anchor preservation rule:
 * For an anchor day D (e.g. 31), when calculating month M in year Y:
 * clampedDay = min(D, getDaysInMonth(Y, M)).
 * The anchor day D is never mutated.
 */
export function calculateNextOccurrenceDate(anchorDay, currentDueDate, frequency, intervalCount = 1) {
  if (frequency === 'one_time') {
    return null; // One-time schedules have no subsequent occurrence
  }

  const monthStep = getFrequencyMonthStep(frequency, intervalCount);
  if (monthStep <= 0) {
    throw new Error(`[ScheduleCalculator] Unsupported frequency for recurrence: "${frequency}"`);
  }

  const { year, month } = parseCivilDate(currentDueDate);

  // Advance by monthStep
  const totalMonths = (year * 12 + (month - 1)) + monthStep;
  const targetYear = Math.floor(totalMonths / 12);
  const targetMonth = (totalMonths % 12) + 1;

  // Clamp to max days in target month while preserving anchorDay
  const maxDays = getDaysInMonth(targetYear, targetMonth);
  const targetDay = Math.min(anchorDay, maxDays);

  return formatCivilDate(targetYear, targetMonth, targetDay);
}

/**
 * Returns rolling lookahead window from reference date.
 */
export function getRollingLookaheadWindow(referenceDate = todayCivil(), daysAhead = 90) {
  return {
    startDate: referenceDate,
    endDate: addDays(referenceDate, daysAhead),
  };
}

/**
 * Generates an array of occurrence descriptors within [windowStartDate, windowEndDate].
 * Idempotently evaluates schedule parameters, anchor preservation, and schedule end date.
 *
 * @param {Object} schedule - Schedule object with { id, item_id, user_id, frequency, interval_count, anchor_day, start_date, end_date, next_due_date }
 * @param {string} windowStartDate - YYYY-MM-DD
 * @param {string} windowEndDate - YYYY-MM-DD
 * @param {number|null} nominalAmountMinor
 * @param {string} currency
 * @returns {Array<Object>} Generated occurrence descriptors
 */
export function generateOccurrencesInRange(
  schedule,
  windowStartDate,
  windowEndDate,
  nominalAmountMinor = null,
  currency = 'INR'
) {
  const {
    id: scheduleId,
    item_id: itemId,
    user_id: userId,
    frequency,
    interval_count = 1,
    anchor_day: rawAnchorDay,
    start_date: startDate,
    end_date: scheduleEndDate = null,
  } = schedule;

  if (!frequency || !startDate) {
    throw new Error('[ScheduleCalculator] Missing required schedule parameters: frequency, start_date.');
  }

  const occurrences = [];

  // Effective anchor day: from schedule or parsed from start_date
  const anchorDay = rawAnchorDay || parseCivilDate(startDate).day;

  // Handle one-time schedule
  if (frequency === 'one_time') {
    const singleDue = schedule.next_due_date || startDate;
    const inWindow = singleDue >= windowStartDate && singleDue <= windowEndDate;
    const beforeScheduleEnd = !scheduleEndDate || singleDue <= scheduleEndDate;

    if (inWindow && beforeScheduleEnd) {
      occurrences.push({
        scheduleId,
        itemId,
        userId,
        dueDate: singleDue,
        nominalAmountMinor,
        currency,
        lifecycleStatus: 'open',
      });
    }
    return occurrences;
  }

  // Recurring schedule: walk from start_date forward up to windowEndDate
  let cursorDate = startDate;

  // If start_date day doesn't match anchor day clamped to start month, clamp it
  const startParts = parseCivilDate(startDate);
  const startMaxDays = getDaysInMonth(startParts.year, startParts.month);
  const initialClampedDay = Math.min(anchorDay, startMaxDays);
  cursorDate = formatCivilDate(startParts.year, startParts.month, initialClampedDay);

  // If calculated cursorDate precedes schedule start_date, advance to next
  if (cursorDate < startDate) {
    cursorDate = calculateNextOccurrenceDate(anchorDay, cursorDate, frequency, interval_count);
  }

  const MAX_OCCURRENCES = 500; // Safety guard
  let count = 0;

  while (cursorDate && cursorDate <= windowEndDate && count < MAX_OCCURRENCES) {
    count++;

    // Check if cursorDate exceeds schedule end_date
    if (scheduleEndDate && cursorDate > scheduleEndDate) {
      break;
    }

    // Include if within window
    if (cursorDate >= windowStartDate) {
      occurrences.push({
        scheduleId,
        itemId,
        userId,
        dueDate: cursorDate,
        nominalAmountMinor,
        currency,
        lifecycleStatus: 'open',
      });
    }

    // Advance to next due date using deterministic anchor preservation
    cursorDate = calculateNextOccurrenceDate(anchorDay, cursorDate, frequency, interval_count);
  }

  return occurrences;
}
