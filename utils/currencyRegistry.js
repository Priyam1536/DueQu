// Centralized ISO 4217 Currency and Minor Unit Precision Registry

const ZERO_DECIMAL_CURRENCIES = new Set([
  'BIF', 'CLP', 'DJF', 'GNF', 'JPY', 'KMF', 'KRW', 'MGA', 'PYG', 'RWF', 'UGX', 'VND', 'VUV', 'XAF', 'XOF', 'XPF'
]);

const THREE_DECIMAL_CURRENCIES = new Set([
  'BHD', 'IQD', 'JOD', 'KWD', 'LYD', 'OMR', 'TND'
]);

export const MAX_SAFE_MINOR_AMOUNT = 1000000000000; // 1 trillion minor units

export const CURRENCY_SYMBOLS = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  CAD: 'CA$',
  AUD: 'A$',
  JPY: '¥',
  SGD: 'S$',
  AED: 'د.إ',
  SAR: '﷼',
  BRL: 'R$',
  ZAR: 'R',
  NZD: 'NZ$',
  CHF: 'CHF',
  SEK: 'kr',
  NOK: 'kr',
  DKK: 'kr',
  MXN: 'Mex$',
  MYR: 'RM',
  IDR: 'Rp',
  THB: '฿',
  PHP: '₱',
  VND: '₫',
  KRW: '₩',
  PLN: 'zł',
  TRY: '₺',
  EGP: 'E£',
  NGN: '₦',
  KES: 'KSh',
  ARS: '$',
  CLP: 'CLP$',
  COP: 'COL$',
  ILS: '₪',
  HKD: 'HK$',
  TWD: 'NT$',
  CZK: 'Kč',
  HUF: 'Ft',
  RON: 'lei',
  BDT: '৳',
  PKR: '₨',
  LKR: 'Rs',
  NPR: 'रू',
};

export const SUPPORTED_CURRENCIES = Object.keys(CURRENCY_SYMBOLS);

export const SUPPORTED_REGIONS = [
  { code: 'IN', name: 'India', currency: 'INR', symbol: '₹' },
  { code: 'US', name: 'United States', currency: 'USD', symbol: '$' },
  { code: 'GB', name: 'United Kingdom', currency: 'GBP', symbol: '£' },
  { code: 'CA', name: 'Canada', currency: 'CAD', symbol: 'CA$' },
  { code: 'AU', name: 'Australia', currency: 'AUD', symbol: 'A$' },
  { code: 'DE', name: 'Germany', currency: 'EUR', symbol: '€' },
  { code: 'FR', name: 'France', currency: 'EUR', symbol: '€' },
  { code: 'JP', name: 'Japan', currency: 'JPY', symbol: '¥' },
  { code: 'SG', name: 'Singapore', currency: 'SGD', symbol: 'S$' },
  { code: 'AE', name: 'United Arab Emirates', currency: 'AED', symbol: 'د.إ' },
];

/**
 * Returns currency symbol for display (e.g. '₹' or '$')
 */
export function getCurrencySymbol(currency = 'INR') {
  const code = (currency || 'INR').toUpperCase();
  return CURRENCY_SYMBOLS[code] || code;
}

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
 * Uses 'en-IN' for INR and 'en-US' for USD.
 */
export function formatMinorCurrency(minorAmount, currency = 'INR') {
  if (minorAmount == null) return '';
  const code = (currency || 'INR').toUpperCase();
  const decimals = getCurrencyDecimals(code);
  const major = toMajorUnits(minorAmount, code);
  const localeMap = {
    INR: 'en-IN',
    USD: 'en-US',
    GBP: 'en-GB',
    EUR: 'de-DE',
    CAD: 'en-CA',
    AUD: 'en-AU',
    JPY: 'ja-JP',
    SGD: 'en-SG',
    AED: 'ar-AE',
    SAR: 'ar-SA',
  };
  const locale = localeMap[code] || 'en-US';

  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    }).format(major);
  } catch {
    const sym = getCurrencySymbol(code);
    return `${sym}${major.toFixed(decimals)}`;
  }
}

/**
 * Formats major units into localized display currency string.
 */
export function formatMajorCurrency(majorAmount, currency = 'INR') {
  if (majorAmount == null) return '';
  const code = (currency || 'INR').toUpperCase();
  const minor = toMinorUnits(majorAmount, code);
  return formatMinorCurrency(minor, code);
}

/**
 * Formats minor units into compact display currency notation.
 * For INR:
 * - Below ₹1 lakh (1,00,000): normal Indian number format (e.g., ₹9,999, ₹49,500, ₹99,727)
 * - ₹1 lakh to below ₹1 crore: uses 'L' (e.g., ₹1.00L, ₹1.29L, ₹5.75L)
 * - ₹1 crore and above: uses 'Cr' (e.g., ₹1.00Cr, ₹1.25Cr)
 *
 * For USD / other currencies:
 * - Uses standard compact notation (e.g., $1.5K, $1.25M)
 */
export function formatCompactMinorCurrency(minorAmount, currency = 'INR') {
  if (minorAmount == null) return '';
  const code = (currency || 'INR').toUpperCase();
  const major = toMajorUnits(minorAmount, code);
  const sym = getCurrencySymbol(code);

  if (code === 'INR') {
    if (major >= 10000000) {
      // 1 Crore and above
      const cr = (major / 10000000).toFixed(2);
      return `${sym}${cr}Cr`;
    }
    if (major >= 100000) {
      // 1 Lakh to below 1 Crore
      const lk = (major / 100000).toFixed(2);
      return `${sym}${lk}L`;
    }
    // Below 1 Lakh: normal Indian-formatted numerical amount
    const isInteger = Math.round(major) === major;
    const formattedNum = new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: isInteger ? 0 : 2,
      maximumFractionDigits: 2,
    }).format(major);
    return `${sym}${formattedNum}`;
  }

  // Non-INR currencies (e.g. USD, EUR, GBP)
  if (major >= 1000000) {
    const m = (major / 1000000).toFixed(2);
    return `${sym}${m}M`;
  }
  if (major >= 10000) {
    const k = (major / 1000).toFixed(1);
    return `${sym}${k}K`;
  }
  return formatMinorCurrency(minorAmount, code);
}

/**
 * Formats major units into compact display currency string.
 */
export function formatCompactMajorCurrency(majorAmount, currency = 'INR') {
  if (majorAmount == null) return '';
  const code = (currency || 'INR').toUpperCase();
  const minor = toMinorUnits(majorAmount, code);
  return formatCompactMinorCurrency(minor, code);
}

