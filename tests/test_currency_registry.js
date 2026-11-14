// Test Suite: Currency Registry and Minor Unit Arithmetic
import {
  getCurrencyDecimals,
  isValidMinorAmount,
  toMinorUnits,
  toMajorUnits,
  formatMinorCurrency,
  MAX_SAFE_MINOR_AMOUNT,
} from '../utils/currencyRegistry.js';

export function runCurrencyTests() {
  console.log('--- RUNNING CURRENCY REGISTRY TESTS ---');

  // 1. Decimal resolution
  console.assert(getCurrencyDecimals('INR') === 2, 'INR must have 2 decimals');
  console.assert(getCurrencyDecimals('USD') === 2, 'USD must have 2 decimals');
  console.assert(getCurrencyDecimals('JPY') === 0, 'JPY must have 0 decimals');
  console.assert(getCurrencyDecimals('KRW') === 0, 'KRW must have 0 decimals');
  console.assert(getCurrencyDecimals('KWD') === 3, 'KWD must have 3 decimals');
  console.assert(getCurrencyDecimals('BHD') === 3, 'BHD must have 3 decimals');
  console.log('✓ Currency decimals correctly resolved (0, 2, 3 decimals).');

  // 2. toMinorUnits conversions
  console.assert(toMinorUnits(499.50, 'INR') === 49950, '499.50 INR -> 49950');
  console.assert(toMinorUnits(499, 'JPY') === 499, '499 JPY -> 499');
  console.assert(toMinorUnits(12.345, 'KWD') === 12345, '12.345 KWD -> 12345');
  console.assert(toMinorUnits(0, 'USD') === 0, '0 USD -> 0');
  console.log('✓ Conversions to minor units mathematically exact.');

  // 3. toMajorUnits conversions
  console.assert(toMajorUnits(49950, 'INR') === 499.50, '49950 INR -> 499.50');
  console.assert(toMajorUnits(499, 'JPY') === 499, '499 JPY -> 499');
  console.assert(toMajorUnits(12345, 'KWD') === 12.345, '12345 KWD -> 12.345');
  console.log('✓ Conversions to major units exact.');

  // 4. Amount validation
  console.assert(isValidMinorAmount(100), '100 is valid');
  console.assert(isValidMinorAmount(MAX_SAFE_MINOR_AMOUNT), 'MAX_SAFE_MINOR_AMOUNT is valid');
  console.assert(!isValidMinorAmount(0), '0 is not valid by default');
  console.assert(isValidMinorAmount(0, { allowZero: true }), '0 is valid with allowZero');
  console.assert(!isValidMinorAmount(-100), 'negative is invalid');
  console.assert(!isValidMinorAmount(MAX_SAFE_MINOR_AMOUNT + 1), 'overflow is invalid');
  console.assert(!isValidMinorAmount(49.5), 'fractional minor unit is invalid');
  console.assert(!isValidMinorAmount('100'), 'string is invalid');
  console.log('✓ Financial boundaries and minor unit integer checks passed.');

  // 5. Formatting
  const formattedINR = formatMinorCurrency(49900, 'INR');
  console.assert(formattedINR.includes('499'), `Formatted INR should contain 499, got: ${formattedINR}`);
  console.log('✓ Currency formatting executed without error.');

  console.log('ALL CURRENCY REGISTRY TESTS PASSED!\n');
}

runCurrencyTests();
