// ISO 3166-1 Country and Default Currency Mapping Registry

export const COUNTRIES = [
  { code: 'IN', name: 'India', flag: '🇮🇳', currency: 'INR', currencyName: 'Indian Rupee', symbol: '₹' },
  { code: 'US', name: 'United States', flag: '🇺🇸', currency: 'USD', currencyName: 'US Dollar', symbol: '$' },
  { code: 'GB', name: 'United Kingdom', flag: '🇬🇧', currency: 'GBP', currencyName: 'British Pound', symbol: '£' },
  { code: 'CA', name: 'Canada', flag: '🇨🇦', currency: 'CAD', currencyName: 'Canadian Dollar', symbol: 'CA$' },
  { code: 'AU', name: 'Australia', flag: '🇦🇺', currency: 'AUD', currencyName: 'Australian Dollar', symbol: 'A$' },
  { code: 'DE', name: 'Germany', flag: '🇩🇪', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'FR', name: 'France', flag: '🇫🇷', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'JP', name: 'Japan', flag: '🇯🇵', currency: 'JPY', currencyName: 'Japanese Yen', symbol: '¥' },
  { code: 'SG', name: 'Singapore', flag: '🇸🇬', currency: 'SGD', currencyName: 'Singapore Dollar', symbol: 'S$' },
  { code: 'AE', name: 'United Arab Emirates', flag: '🇦🇪', currency: 'AED', currencyName: 'UAE Dirham', symbol: 'د.إ' },
  { code: 'SA', name: 'Saudi Arabia', flag: '🇸🇦', currency: 'SAR', currencyName: 'Saudi Riyal', symbol: '﷼' },
  { code: 'BR', name: 'Brazil', flag: '🇧🇷', currency: 'BRL', currencyName: 'Brazilian Real', symbol: 'R$' },
  { code: 'ZA', name: 'South Africa', flag: '🇿🇦', currency: 'ZAR', currencyName: 'South African Rand', symbol: 'R' },
  { code: 'NZ', name: 'New Zealand', flag: '🇳🇿', currency: 'NZD', currencyName: 'New Zealand Dollar', symbol: 'NZ$' },
  { code: 'CH', name: 'Switzerland', flag: '🇨🇭', currency: 'CHF', currencyName: 'Swiss Franc', symbol: 'CHF' },
  { code: 'IT', name: 'Italy', flag: '🇮🇹', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'ES', name: 'Spain', flag: '🇪🇸', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'NL', name: 'Netherlands', flag: '🇳🇱', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'SE', name: 'Sweden', flag: '🇸🇪', currency: 'SEK', currencyName: 'Swedish Krona', symbol: 'kr' },
  { code: 'NO', name: 'Norway', flag: '🇳🇴', currency: 'NOK', currencyName: 'Norwegian Krone', symbol: 'kr' },
  { code: 'DK', name: 'Denmark', flag: '🇩🇰', currency: 'DKK', currencyName: 'Danish Krone', symbol: 'kr' },
  { code: 'MX', name: 'Mexico', flag: '🇲🇽', currency: 'MXN', currencyName: 'Mexican Peso', symbol: 'Mex$' },
  { code: 'MY', name: 'Malaysia', flag: '🇲🇾', currency: 'MYR', currencyName: 'Malaysian Ringgit', symbol: 'RM' },
  { code: 'ID', name: 'Indonesia', flag: '🇮🇩', currency: 'IDR', currencyName: 'Indonesian Rupiah', symbol: 'Rp' },
  { code: 'TH', name: 'Thailand', flag: '🇹🇭', currency: 'THB', currencyName: 'Thai Baht', symbol: '฿' },
  { code: 'PH', name: 'Philippines', flag: '🇵🇭', currency: 'PHP', currencyName: 'Philippine Peso', symbol: '₱' },
  { code: 'VN', name: 'Vietnam', flag: '🇻🇳', currency: 'VND', currencyName: 'Vietnamese Dong', symbol: '₫' },
  { code: 'KR', name: 'South Korea', flag: '🇰🇷', currency: 'KRW', currencyName: 'South Korean Won', symbol: '₩' },
  { code: 'IE', name: 'Ireland', flag: '🇮🇪', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'PL', name: 'Poland', flag: '🇵🇱', currency: 'PLN', currencyName: 'Polish Zloty', symbol: 'zł' },
  { code: 'TR', name: 'Turkey', flag: '🇹🇷', currency: 'TRY', currencyName: 'Turkish Lira', symbol: '₺' },
  { code: 'EG', name: 'Egypt', flag: '🇪🇬', currency: 'EGP', currencyName: 'Egyptian Pound', symbol: 'E£' },
  { code: 'NG', name: 'Nigeria', flag: '🇳🇬', currency: 'NGN', currencyName: 'Nigerian Naira', symbol: '₦' },
  { code: 'KE', name: 'Kenya', flag: '🇰🇪', currency: 'KES', currencyName: 'Kenyan Shilling', symbol: 'KSh' },
  { code: 'AR', name: 'Argentina', flag: '🇦🇷', currency: 'ARS', currencyName: 'Argentine Peso', symbol: '$' },
  { code: 'CL', name: 'Chile', flag: '🇨🇱', currency: 'CLP', currencyName: 'Chilean Peso', symbol: 'CLP$' },
  { code: 'CO', name: 'Colombia', flag: '🇨🇴', currency: 'COP', currencyName: 'Colombian Peso', symbol: 'COL$' },
  { code: 'IL', name: 'Israel', flag: '🇮🇱', currency: 'ILS', currencyName: 'Israeli Shekel', symbol: '₪' },
  { code: 'HK', name: 'Hong Kong', flag: '🇭🇰', currency: 'HKD', currencyName: 'Hong Kong Dollar', symbol: 'HK$' },
  { code: 'TW', name: 'Taiwan', flag: '🇹🇼', currency: 'TWD', currencyName: 'New Taiwan Dollar', symbol: 'NT$' },
  { code: 'AT', name: 'Austria', flag: '🇦🇹', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'BE', name: 'Belgium', flag: '🇧🇪', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'PT', name: 'Portugal', flag: '🇵🇹', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'GR', name: 'Greece', flag: '🇬🇷', currency: 'EUR', currencyName: 'Euro', symbol: '€' },
  { code: 'CZ', name: 'Czech Republic', flag: '🇨🇿', currency: 'CZK', currencyName: 'Czech Koruna', symbol: 'Kč' },
  { code: 'HU', name: 'Hungary', flag: '🇭🇺', currency: 'HUF', currencyName: 'Hungarian Forint', symbol: 'Ft' },
  { code: 'RO', name: 'Romania', flag: '🇷🇴', currency: 'RON', currencyName: 'Romanian Leu', symbol: 'lei' },
  { code: 'BD', name: 'Bangladesh', flag: '🇧🇩', currency: 'BDT', currencyName: 'Bangladeshi Taka', symbol: '৳' },
  { code: 'PK', name: 'Pakistan', flag: '🇵🇰', currency: 'PKR', currencyName: 'Pakistani Rupee', symbol: '₨' },
  { code: 'LK', name: 'Sri Lanka', flag: '🇱🇰', currency: 'LKR', currencyName: 'Sri Lankan Rupee', symbol: 'Rs' },
  { code: 'NP', name: 'Nepal', flag: '🇳🇵', currency: 'NPR', currencyName: 'Nepalese Rupee', symbol: 'रू' },
];

export const DEFAULT_COUNTRY = COUNTRIES[0]; // India

export function getCountryByCode(code = 'IN') {
  const normalized = (code || 'IN').toUpperCase();
  return COUNTRIES.find((c) => c.code === normalized) || DEFAULT_COUNTRY;
}

export function searchCountries(query = '') {
  if (!query || !query.trim()) return COUNTRIES;
  const q = query.trim().toLowerCase();
  return COUNTRIES.filter(
    (c) =>
      c.name.toLowerCase().includes(q) ||
      c.code.toLowerCase().includes(q) ||
      c.currency.toLowerCase().includes(q) ||
      c.currencyName.toLowerCase().includes(q)
  );
}
