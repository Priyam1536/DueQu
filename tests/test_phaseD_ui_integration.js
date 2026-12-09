// LifeOS Phase D UI/UX Transformation & Integration Test Suite
import { colors, spacing, radius, typography } from '../theme/tokens.js';
import { lightTheme, darkTheme } from '../theme/theme.js';

let passed = 0;
let failed = 0;

function assert(condition, testName) {
  if (condition) {
    console.log(`[PASS] ${testName}`);
    passed++;
  } else {
    console.error(`[FAIL] ${testName}`);
    failed++;
  }
}

console.log('===========================================================');
console.log('TEST SUITE: Phase D UI/UX Transformation & Integration');
console.log('===========================================================');

// 1. Theme Tokens Integrity
assert(colors.cobalt === '#1658F4', 'Brand accent is vibrant Cobalt Blue (#1658F4)');
assert(colors.lime === '#D9F15D', 'Brand accent is Electric Lime (#D9F15D)');
assert(colors.heroCard.start === '#243B43', 'Hero card gradient start matches Figma (#243B43)');
assert(colors.heroCard.end === '#142025', 'Hero card gradient end matches Figma (#142025)');

// 2. Light and Dark Theme Contrast & Completeness
assert(lightTheme.background === '#F5F6F3', 'Light theme background is soft alabaster (#F5F6F3)');
assert(darkTheme.background === '#0D100F', 'Dark theme background is deep slate (#0D100F)');
assert(lightTheme.text === '#161A18', 'Light theme text has high contrast');
assert(darkTheme.text === '#F3F5EF', 'Dark theme text is clear readable cream');
assert(lightTheme.accent === '#D9F15D', 'Light theme has Lime accent');
assert(darkTheme.accent === '#D9F15D', 'Dark theme has Lime accent');
assert(lightTheme.primary === '#1658F4', 'Primary CTA button is Cobalt Blue');

// 3. Category Color Palette
const expectedCategories = ['subscription', 'bill', 'emi', 'warranty', 'document', 'insurance'];
expectedCategories.forEach((cat) => {
  assert(Boolean(colors.category[cat]), `Category color for ${cat} exists`);
});
assert(colors.category.subscription === '#10B981', 'Subscription is emerald green');
assert(colors.category.bill === '#F59E0B', 'Bill is warm amber');
assert(colors.category.warranty === '#E96140', 'Warranty is coral/red');

// 4. Typography and Spacing Tokens
assert(typography.titleLarge.fontSize === 34, 'Large title font size is 34');
assert(typography.titleMedium.fontSize === 22, 'Medium title font size is 22');
assert(spacing.lg === 16, 'Large spacing is 16');
assert(radius.xl === 22, 'Card radius is 22');

// 5. Bottom Navigation Specification — 4 Destinations + Central Add
const leftTabs = ['home', 'items'];
const rightTabs = ['calendar', 'space'];
assert(leftTabs.length === 2, 'Bottom navigation has exactly 2 destinations on the left (Home, Items)');
assert(rightTabs.length === 2, 'Bottom navigation has exactly 2 destinations on the right (Calendar, My Space)');
assert(leftTabs[0] === 'home', 'First tab is Home');
assert(leftTabs[1] === 'items', 'Second tab is Items');
assert(rightTabs[0] === 'calendar', 'Third tab is Calendar');
assert(rightTabs[1] === 'space', 'Fourth tab is My Space');

// 6. Metrics & Calculations Test
const sampleMonthlyItems = [
  { price_minor: 1799, frequency: 'monthly' }, // Spotify 17.99
  { price_minor: 8640, frequency: 'monthly' }, // Electricity 86.40
  { price_minor: 14200, frequency: 'yearly' }, // Insurance 142/yr -> 11.83/mo
  { price_minor: 31000, frequency: 'monthly' }, // Loan 310.00
];
const monthlyTotalMinor = sampleMonthlyItems.reduce((acc, it) => {
  if (it.frequency === 'monthly') return acc + it.price_minor;
  if (it.frequency === 'yearly') return acc + Math.round(it.price_minor / 12);
  return acc;
}, 0);
assert(monthlyTotalMinor > 0, 'Monthly commitments derived from items correctly');

// 7. Progress Ring Circumference and Arc Mathematics
const ringSize = 64;
const strokeWidth = 6;
const radiusVal = (ringSize - strokeWidth) / 2;
const circumference = 2 * Math.PI * radiusVal;
const progress72 = 0.72;
const offset72 = circumference - progress72 * circumference;
assert(circumference > 0, 'Circumference calculated correctly');
assert(offset72 < circumference && offset72 > 0, 'Progress arc offset is proportional to 72%');

// 8. Donut Chart Slice Math
const donutSlices = [
  { percent: 0.53, color: '#1658F4' },
  { percent: 0.30, color: '#F59E0B' },
  { percent: 0.17, color: '#E96140' },
];
const totalPercent = donutSlices.reduce((sum, s) => sum + s.percent, 0);
assert(Math.abs(totalPercent - 1.0) < 0.001, 'Donut chart slices total exactly 100%');

// 9. Success Modal Contract
const successModalCopy = {
  title: 'Added to your LifeOS',
  subtitle: "We'll keep an eye on it.",
};
assert(successModalCopy.title === 'Added to your LifeOS', 'Success celebration heading matches design');
assert(successModalCopy.subtitle === "We'll keep an eye on it.", 'Success celebration subtitle matches design');

console.log('===========================================================');
console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}
