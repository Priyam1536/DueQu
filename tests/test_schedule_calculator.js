// Test Suite: utils/scheduleCalculator.js
import {
  todayCivil,
  parseCivilDate,
  formatCivilDate,
  addDays,
  compareCivilDates,
  daysBetween,
  getFrequencyMonthStep,
  calculateNextOccurrenceDate,
  getRollingLookaheadWindow,
  generateOccurrencesInRange,
} from '../utils/scheduleCalculator.js';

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

console.log('===========================================================');
console.log('TEST SUITE: utils/scheduleCalculator.js');
console.log('===========================================================');

// 1. Civil date formatting and arithmetic
const parsed = parseCivilDate('2026-03-15');
assert(parsed.year === 2026 && parsed.month === 3 && parsed.day === 15, 'parseCivilDate parses components');
assert(formatCivilDate(2026, 3, 15) === '2026-03-15', 'formatCivilDate formats with leading zeros');
assert(addDays('2026-01-30', 3) === '2026-02-02', 'addDays rolls over month');
assert(addDays('2024-02-28', 1) === '2024-02-29', 'addDays handles leap year Feb 29');
assert(addDays('2026-02-28', 1) === '2026-03-01', 'addDays handles non-leap year Feb 28');
assert(compareCivilDates('2026-01-01', '2026-01-02') === -1, 'compareCivilDates smaller');
assert(compareCivilDates('2026-05-10', '2026-05-10') === 0, 'compareCivilDates equal');
assert(compareCivilDates('2026-05-11', '2026-05-10') === 1, 'compareCivilDates greater');
assert(daysBetween('2026-01-01', '2026-01-10') === 9, 'daysBetween calculates difference');

// 2. Frequency month steps
assert(getFrequencyMonthStep('monthly', 1) === 1, 'monthly step 1');
assert(getFrequencyMonthStep('monthly', 2) === 2, 'bimonthly step 2');
assert(getFrequencyMonthStep('quarterly', 1) === 3, 'quarterly step 3');
assert(getFrequencyMonthStep('yearly', 1) === 12, 'yearly step 12');

// 3. Anchor Day Preservation: Monthly Jan 31 -> Feb 28/29 -> Mar 31 -> Apr 30 -> May 31
const anchor31 = 31;
let current = '2026-01-31';

current = calculateNextOccurrenceDate(anchor31, current, 'monthly', 1);
assert(current === '2026-02-28', 'Jan 31 -> Feb 28 in non-leap year 2026');

current = calculateNextOccurrenceDate(anchor31, current, 'monthly', 1);
assert(current === '2026-03-31', 'Feb 28 -> Mar 31 (anchor day 31 preserved!)');

current = calculateNextOccurrenceDate(anchor31, current, 'monthly', 1);
assert(current === '2026-04-30', 'Mar 31 -> Apr 30 (30-day month clamped)');

current = calculateNextOccurrenceDate(anchor31, current, 'monthly', 1);
assert(current === '2026-05-31', 'Apr 30 -> May 31 (anchor day 31 preserved!)');

current = calculateNextOccurrenceDate(anchor31, current, 'monthly', 1);
assert(current === '2026-06-30', 'May 31 -> Jun 30');

current = calculateNextOccurrenceDate(anchor31, current, 'monthly', 1);
assert(current === '2026-07-31', 'Jun 30 -> Jul 31');

// 4. Leap Year 2024 Anchor Day 31
let leapCurrent = '2024-01-31';
leapCurrent = calculateNextOccurrenceDate(anchor31, leapCurrent, 'monthly', 1);
assert(leapCurrent === '2024-02-29', 'Jan 31 -> Feb 29 in leap year 2024');

leapCurrent = calculateNextOccurrenceDate(anchor31, leapCurrent, 'monthly', 1);
assert(leapCurrent === '2024-03-31', 'Feb 29 -> Mar 31 in leap year 2024 (preserved!)');

// 5. Yearly Recurrence with Anchor Feb 29
const anchor29 = 29;
let yearlyCurrent = '2024-02-29';

yearlyCurrent = calculateNextOccurrenceDate(anchor29, yearlyCurrent, 'yearly', 1);
assert(yearlyCurrent === '2025-02-28', 'Yearly 2024-02-29 -> 2025-02-28');

yearlyCurrent = calculateNextOccurrenceDate(anchor29, yearlyCurrent, 'yearly', 1);
assert(yearlyCurrent === '2026-02-28', 'Yearly 2025-02-28 -> 2026-02-28');

yearlyCurrent = calculateNextOccurrenceDate(anchor29, yearlyCurrent, 'yearly', 1);
assert(yearlyCurrent === '2027-02-28', 'Yearly 2026-02-28 -> 2027-02-28');

yearlyCurrent = calculateNextOccurrenceDate(anchor29, yearlyCurrent, 'yearly', 1);
assert(yearlyCurrent === '2028-02-29', 'Yearly 2027-02-28 -> 2028-02-29 (anchor 29 restored in next leap year!)');

// 6. Quarterly Recurrence with Anchor 31
let quarterly = '2026-01-31';
quarterly = calculateNextOccurrenceDate(anchor31, quarterly, 'quarterly', 1);
assert(quarterly === '2026-04-30', 'Quarterly: Jan 31 -> Apr 30');

quarterly = calculateNextOccurrenceDate(anchor31, quarterly, 'quarterly', 1);
assert(quarterly === '2026-07-31', 'Quarterly: Apr 30 -> Jul 31 (anchor 31 restored!)');

quarterly = calculateNextOccurrenceDate(anchor31, quarterly, 'quarterly', 1);
assert(quarterly === '2026-10-31', 'Quarterly: Jul 31 -> Oct 31');

quarterly = calculateNextOccurrenceDate(anchor31, quarterly, 'quarterly', 1);
assert(quarterly === '2027-01-31', 'Quarterly: Oct 31 -> Jan 31 (+1 year)');

// 7. Interval Count = 2 (Bimonthly)
let bimonthly = '2026-01-31';
bimonthly = calculateNextOccurrenceDate(anchor31, bimonthly, 'monthly', 2);
assert(bimonthly === '2026-03-31', 'Bimonthly: Jan 31 -> Mar 31');

bimonthly = calculateNextOccurrenceDate(anchor31, bimonthly, 'monthly', 2);
assert(bimonthly === '2026-05-31', 'Bimonthly: Mar 31 -> May 31');

// 8. One-time schedule
assert(calculateNextOccurrenceDate(15, '2026-04-15', 'one_time') === null, 'One-time returns null for next occurrence');

// 9. Rolling Lookahead Window
const window = getRollingLookaheadWindow('2026-03-01', 90);
assert(window.startDate === '2026-03-01', 'Window start date');
assert(window.endDate === '2026-05-30', 'Window end date 90 days ahead');

// 10. generateOccurrencesInRange - Monthly Subscription
const monthlySchedule = {
  id: 'sch-1',
  item_id: 'item-sub',
  user_id: 'user-1',
  frequency: 'monthly',
  interval_count: 1,
  anchor_day: 31,
  start_date: '2026-01-31',
  next_due_date: '2026-01-31',
};

const occs = generateOccurrencesInRange(monthlySchedule, '2026-01-01', '2026-04-15', 64900, 'INR');
assert(occs.length === 3, 'Generates 3 occurrences in Jan-Apr window (Jan 31, Feb 28, Mar 31)');
assert(occs[0].dueDate === '2026-01-31', 'First occurrence is Jan 31');
assert(occs[1].dueDate === '2026-02-28', 'Second occurrence is Feb 28');
assert(occs[2].dueDate === '2026-03-31', 'Third occurrence is Mar 31');
assert(occs[0].nominalAmountMinor === 64900, 'Nominal amount passed through');
assert(occs[0].currency === 'INR', 'Currency passed through');

// 11. generateOccurrencesInRange - Schedule End Date Boundary
const boundedSchedule = {
  id: 'sch-2',
  item_id: 'item-gym',
  user_id: 'user-1',
  frequency: 'monthly',
  interval_count: 1,
  anchor_day: 15,
  start_date: '2026-01-15',
  end_date: '2026-03-01', // Gym membership ends March 1
};
const boundedOccs = generateOccurrencesInRange(boundedSchedule, '2026-01-01', '2026-06-01', 200000, 'INR');
assert(boundedOccs.length === 2, 'Respects schedule end_date (only Jan 15 and Feb 15 generated)');
assert(boundedOccs[0].dueDate === '2026-01-15', 'Jan 15 generated');
assert(boundedOccs[1].dueDate === '2026-02-15', 'Feb 15 generated');

// 12. generateOccurrencesInRange - One-time Schedule
const oneTimeSchedule = {
  id: 'sch-3',
  item_id: 'item-bill',
  user_id: 'user-1',
  frequency: 'one_time',
  interval_count: 1,
  anchor_day: 20,
  start_date: '2026-04-20',
  next_due_date: '2026-04-20',
};
const oneTimeOccs = generateOccurrencesInRange(oneTimeSchedule, '2026-04-01', '2026-05-01', 150000, 'INR');
assert(oneTimeOccs.length === 1, 'One-time schedule generates exactly 1 occurrence');
assert(oneTimeOccs[0].dueDate === '2026-04-20', 'One-time due date matches');

const oneTimeOutside = generateOccurrencesInRange(oneTimeSchedule, '2026-05-01', '2026-06-01', 150000, 'INR');
assert(oneTimeOutside.length === 0, 'One-time outside window generates 0 occurrences');

console.log('===========================================================');
console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}
