// Centralized ISO 4217 Currency and Minor Unit Precision Registry

const ZERO_DECIMAL_CURRENCIES = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF'
]);

const THREE_DECIMAL_CURRENCIES = new Set([
  'BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND'
]);

export const MAX_SAFE_MINOR_AMOUNT = 1000000000000; // 1 trillion minor units

/**
 * Returns the minor unit decimals (scale factor) for a given ISO 4217 currency.
 */
export function getCurrencyDecimals(currency = 'INR') {
  const code = (currency || 'INR').toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(code)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(code)) return 3;
  return 2;
}

/**
 * Validates whether an amount in minor units is a safe positive integer within range.
 */
export function isValidMinorAmount(amountMinor, { allowZero = false } = {}) {
  if (typeof amountMinor !== 'number' || !Number.isInteger(amountMinor)) return false;
  if (allowZero && amountMinor === 0) return true;
  return amountMinor > 0 && amountMinor <= MAX_SAFE_MINOR_AMOUNT;
}

/**
 * Converts a standard major currency amount (e.g. 499.50) to integer minor units (e.g. 49950).
 */
export function toMinorUnits(majorAmount, currency = 'INR') {
  if (typeof majorAmount !== 'number' || isNaN(majorAmount)) {
    throw new Error(`Invalid major amount: ${majorAmount}`);
  }
  const decimals = getCurrencyDecimals(currency);
  const factor = Math.pow(10, decimals);
  const minor = Math.round(majorAmount * factor);
  if (!Number.isSafeInteger(minor)) {
    throw new Error(`Amount exceeds safe integer range: ${majorAmount}`);
  }
  return minor;
}

/**
 * Converts integer minor units back to decimal major currency (e.g. 49950 -> 499.50).
 */
export function toMajorUnits(minorAmount, currency = 'INR') {
  if (typeof minorAmount !== 'number' || !Number.isInteger(minorAmount)) {
    throw new Error(`Invalid minor amount: ${minorAmount}`);
  }
  const decimals = getCurrencyDecimals(currency);
  const factor = Math.pow(10, decimals);
  return minorAmount / factor;
}

/**
 * Formats minor units into localized display currency string.
 */
export function formatMinorCurrency(minorAmount, currency = 'INR') {
  if (minorAmount == null) return '';
  const decimals = getCurrencyDecimals(currency);
  const major = toMajorUnits(minorAmount, currency);
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: (currency || 'INR').toUpperCase(),
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(major);
  } catch {
    return `${currency.toUpperCase()} ${major.toFixed(decimals)}`;
  }
}
