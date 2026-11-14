// Test Suite: models/schemas.js
import {
  isValidCivilDate,
  getDaysInMonth,
  validateCommonLifeItem,
  validateSubscription,
  validateWarranty,
  validateBill,
  validateInsurance,
  validateDocument,
  validateLifeItem,
} from '../models/schemas.js';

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
console.log('TEST SUITE: models/schemas.js');
console.log('===========================================================');

// 1. Civil Date Validation & Days in Month
assert(getDaysInMonth(2024, 2) === 29, '2024 leap year Feb has 29 days');
assert(getDaysInMonth(2026, 2) === 28, '2026 non-leap year Feb has 28 days');
assert(getDaysInMonth(2000, 2) === 29, '2000 leap century Feb has 29 days');
assert(getDaysInMonth(1900, 2) === 28, '1900 non-leap century Feb has 28 days');

assert(isValidCivilDate('2024-02-29') === true, '2024-02-29 is valid leap day');
assert(isValidCivilDate('2026-02-29') === false, '2026-02-29 is invalid (not leap year)');
assert(isValidCivilDate('2026-04-31') === false, 'April has only 30 days');
assert(isValidCivilDate('2026-12-31') === true, 'December 31 is valid');
assert(isValidCivilDate('invalid-date') === false, 'Non-date string is rejected');
assert(isValidCivilDate(null) === false, 'Null is rejected');

// 2. Common Life Item Validation
const itemGood = validateCommonLifeItem({
  userId: 'user-123',
  type: 'subscription',
  title: 'Spotify Premium',
  isPinned: true,
});
assert(itemGood.isValid === true, 'Common item valid');
assert(itemGood.normalized.user_id === 'user-123', 'camelCase userId normalized to snake_case user_id');
assert(itemGood.normalized.is_pinned === 1, 'isPinned converted to 1');
assert(itemGood.normalized.lifecycle_status === 'active', 'Default lifecycle_status is active');
assert(typeof itemGood.normalized.id === 'string' && itemGood.normalized.id.length > 0, 'Auto-generated UUID when id omitted');

const itemBad = validateCommonLifeItem({
  type: 'rocket',
  title: '',
});
assert(itemBad.isValid === false, 'Invalid type and empty title rejected');
assert(itemBad.errors.length >= 3, 'Reports missing user_id, invalid type, empty title');

// 3. Subscription Validation
const subGood = validateSubscription({
  provider: 'Spotify',
  planName: 'Family',
  priceMinor: 19900,
  currency: 'inr',
  billingFrequency: 'monthly',
  trialEndDate: '2026-06-30',
  autoRenew: true,
});
assert(subGood.isValid === true, 'Valid subscription details');
assert(subGood.normalized.currency === 'INR', 'Currency uppercase normalized');
assert(subGood.normalized.price_minor === 19900, 'priceMinor normalized to price_minor');
assert(subGood.normalized.billing_frequency === 'monthly', 'billing_frequency valid');

const subBad = validateSubscription({
  priceMinor: -500,
  currency: 'TOOLONG',
  billingFrequency: 'biweekly',
  trialEndDate: '2026-02-30',
});
assert(subBad.isValid === false, 'Invalid subscription rejected');
assert(subBad.errors.some(e => e.includes('price_minor')), 'Detects negative price_minor');
assert(subBad.errors.some(e => e.includes('currency')), 'Detects invalid currency length');
assert(subBad.errors.some(e => e.includes('billing_frequency')), 'Detects invalid billing frequency');
assert(subBad.errors.some(e => e.includes('trial_end_date')), 'Detects impossible date Feb 30');

// 4. Warranty Validation
const warGood = validateWarranty({
  productName: 'MacBook Pro 16',
  manufacturer: 'Apple',
  purchaseDate: '2025-01-15',
  purchasePriceMinor: 24990000,
  coverageDurationMonths: 24,
  expiryDate: '2027-01-15',
});
assert(warGood.isValid === true, 'Valid warranty details');
assert(warGood.normalized.coverage_duration_months === 24, 'coverage_duration_months normalized');

const warBad = validateWarranty({
  purchaseDate: '2025-05-10',
  expiryDate: '2024-05-10', // Before purchase!
  coverageDurationMonths: 0,
});
assert(warBad.isValid === false, 'Warranty with expiry before purchase rejected');
assert(warBad.errors.some(e => e.includes('expiry_date cannot precede purchase_date')), 'Detects expiry before purchase');
assert(warBad.errors.some(e => e.includes('coverage_duration_months')), 'Detects zero duration months');

// 5. Bill Validation
const billGood = validateBill({
  billerName: 'Tata Power',
  billType: 'utility',
  amountMinor: 450000,
  isVariableAmount: false,
  isAutopay: true,
  lateFeeMinor: 10000,
});
assert(billGood.isValid === true, 'Valid bill details');
assert(billGood.normalized.is_autopay === 1, 'isAutopay normalized to 1');

const billBad = validateBill({
  billType: 'crypto_stake',
  lateFeeMinor: -50,
});
assert(billBad.isValid === false, 'Invalid bill rejected');
assert(billBad.errors.some(e => e.includes('bill_type')), 'Detects invalid bill_type');
assert(billBad.errors.some(e => e.includes('late_fee_minor')), 'Detects negative late_fee_minor');

// 6. Insurance Validation
const insGood = validateInsurance({
  provider: 'Star Health',
  policyNumber: 'POL-998822',
  policyType: 'health',
  premiumAmountMinor: 1500000,
  coverageAmountMinor: 100000000,
  coverageStartDate: '2026-01-01',
  coverageEndDate: '2026-12-31',
});
assert(insGood.isValid === true, 'Valid insurance details');
assert(insGood.normalized.provider === 'Star Health', 'Provider valid');

const insBad = validateInsurance({
  provider: '',
  policyType: 'spaceship',
  coverageStartDate: '2026-05-01',
  coverageEndDate: '2026-04-30',
});
assert(insBad.isValid === false, 'Invalid insurance rejected');
assert(insBad.errors.some(e => e.includes('provider is required')), 'Detects missing provider');
assert(insBad.errors.some(e => e.includes('policy_type')), 'Detects invalid policy_type');
assert(insBad.errors.some(e => e.includes('coverage_end_date cannot precede coverage_start_date')), 'Detects end date before start date');

// 7. Document Validation
const docGood = validateDocument({
  documentType: 'id',
  issuer: 'Govt of India',
  issueDate: '2020-01-01',
  expiryDate: '2030-01-01',
});
assert(docGood.isValid === true, 'Valid document details');
assert(docGood.normalized.document_type === 'id', 'Document type id valid');

// 8. Unified validateLifeItem
const unifiedSub = validateLifeItem(
  { userId: 'u1', type: 'subscription', title: 'Netflix' },
  { priceMinor: 64900, billingFrequency: 'monthly' }
);
assert(unifiedSub.isValid === true, 'Unified validator validates subscription end-to-end');
assert(unifiedSub.normalizedItem.title === 'Netflix', 'Unified normalizedItem correct');
assert(unifiedSub.normalizedDetails.price_minor === 64900, 'Unified normalizedDetails correct');

const unifiedMismatch = validateLifeItem(
  { userId: 'u1', type: 'subscription', title: '' },
  { priceMinor: -10 }
);
assert(unifiedMismatch.isValid === false, 'Unified returns combined errors');
assert(unifiedMismatch.errors.length >= 2, 'Combined errors contains both core and detail errors');

console.log('===========================================================');
console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
console.log('===========================================================');

if (failed > 0) {
  process.exit(1);
}
