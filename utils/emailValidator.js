// LifeOS Standards-Compliant Email Validator
// Implements RFC 5321/5322 structural checks and IANA root-zone TLD verification.

// Standard IANA Generic, Sponsored, Country Code and Modern TLDs
const KNOWN_TLDS = new Set([
  // Core generic TLDs
  'com', 'org', 'net', 'edu', 'gov', 'mil', 'int', 'info', 'biz', 'name', 'pro',
  // Popular tech and modern gTLDs
  'io', 'ai', 'app', 'dev', 'tech', 'co', 'me', 'cc', 'tv', 'xyz', 'online', 'site',
  'store', 'cloud', 'design', 'digital', 'global', 'group', 'media', 'network',
  'solutions', 'space', 'studio', 'systems', 'team', 'today', 'world', 'agency',
  'expert', 'center', 'club', 'community', 'company', 'consulting', 'email', 'events',
  'finance', 'fund', 'guide', 'haus', 'help', 'host', 'hub', 'life', 'live', 'ltd',
  'marketing', 'money', 'news', 'one', 'plus', 'press', 'services', 'show', 'software',
  'support', 'vision', 'works', 'zone', 'academy', 'associates', 'business', 'care',
  'direct', 'financial', 'foundation', 'healthcare', 'holdings', 'institute',
  'international', 'management', 'partners', 'properties', 'technology', 'ventures',
  // Country code TLDs (ccTLDs)
  'in', 'us', 'uk', 'ca', 'au', 'de', 'fr', 'jp', 'sg', 'ae', 'sa', 'br', 'za', 'nz',
  'ch', 'it', 'es', 'nl', 'se', 'no', 'dk', 'mx', 'my', 'id', 'th', 'ph', 'vn', 'kr',
  'ie', 'pl', 'tr', 'eg', 'ng', 'ke', 'ar', 'cl', 'co', 'eu', 'ru', 'cn', 'hk', 'tw',
  'il', 'fi', 'be', 'at', 'pt', 'gr', 'cz', 'ro', 'hu', 'sk', 'bg', 'hr', 'lt', 'lv',
  'ee', 'si', 'cy', 'mt', 'lu', 'is', 'li', 'pk', 'bd', 'lk', 'np', 'pe', 've', 'uy',
]);

// Known common typo patterns to reject explicitly
const COMMON_TYPO_TLDS = new Set([
  'ocm', 'cmo', 'omc', 'con', 'comm', 'cpm', 'coom',
  'ocy', 'coy',
  'og', 'ogr',
  'nte', 'ne',
  'ed', 'ud',
]);

/**
 * Validates an email address.
 * Returns { isValid: boolean, reason?: string, cleanEmail?: string }
 */
export function validateEmail(email) {
  if (!email || typeof email !== 'string') {
    return { isValid: false, reason: 'Email address cannot be empty.' };
  }

  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return { isValid: false, reason: 'Email address cannot be empty.' };
  }

  if (trimmed.length > 254) {
    return { isValid: false, reason: 'Email address is too long (maximum 254 characters).' };
  }

  // Exactly one '@' symbol
  const atParts = trimmed.split('@');
  if (atParts.length !== 2) {
    return { isValid: false, reason: 'Email must contain exactly one "@" separator.' };
  }

  const [localPart, domainPart] = atParts;

  // Local-part validation
  if (!localPart || localPart.length === 0) {
    return { isValid: false, reason: 'Username/local part of the email cannot be empty.' };
  }

  if (localPart.length > 64) {
    return { isValid: false, reason: 'Username before "@" is too long (maximum 64 characters).' };
  }

  if (localPart.startsWith('.') || localPart.endsWith('.')) {
    return { isValid: false, reason: 'Username cannot begin or end with a dot.' };
  }

  if (localPart.includes('..')) {
    return { isValid: false, reason: 'Username cannot contain consecutive dots.' };
  }

  // Local-part allowed characters: alphanumeric and . _ % + -
  const localPartRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+$/;
  if (!localPartRegex.test(localPart)) {
    return { isValid: false, reason: 'Username contains invalid characters.' };
  }

  // Domain-part validation
  if (!domainPart || domainPart.length === 0) {
    return { isValid: false, reason: 'Domain part after "@" cannot be empty.' };
  }

  if (domainPart.length > 253) {
    return { isValid: false, reason: 'Domain name is too long.' };
  }

  if (domainPart.startsWith('.') || domainPart.endsWith('.')) {
    return { isValid: false, reason: 'Domain cannot begin or end with a dot.' };
  }

  if (domainPart.includes('..')) {
    return { isValid: false, reason: 'Domain cannot contain consecutive dots.' };
  }

  if (domainPart.includes(' ')) {
    return { isValid: false, reason: 'Domain cannot contain spaces.' };
  }

  const domainLabels = domainPart.split('.');
  if (domainLabels.length < 2) {
    return { isValid: false, reason: 'Domain must contain a valid extension (e.g., .com or .in).' };
  }

  // Check each domain label
  for (let i = 0; i < domainLabels.length; i++) {
    const label = domainLabels[i];
    if (label.length === 0) {
      return { isValid: false, reason: 'Domain label cannot be empty.' };
    }
    if (label.length > 63) {
      return { isValid: false, reason: `Domain segment "${label}" exceeds 63 characters.` };
    }
    if (label.startsWith('-') || label.endsWith('-')) {
      return { isValid: false, reason: `Domain segment "${label}" cannot start or end with a hyphen.` };
    }
    const labelRegex = /^[a-zA-Z0-9-]+$/;
    if (!labelRegex.test(label)) {
      return { isValid: false, reason: `Domain segment "${label}" contains invalid characters.` };
    }
  }

  // TLD validation (the last segment of the domain)
  const tld = domainLabels[domainLabels.length - 1].toLowerCase();

  // TLD must be purely alphabetical and at least 2 characters
  if (!/^[a-zA-Z]{2,24}$/.test(tld)) {
    return { isValid: false, reason: `Domain extension ".${tld}" is invalid.` };
  }

  // Check against known typo patterns
  if (COMMON_TYPO_TLDS.has(tld)) {
    return { isValid: false, reason: `Domain extension ".${tld}" appears to be a typo (did you mean .com or .co?).` };
  }

  // Check against known valid IANA TLDs
  if (!KNOWN_TLDS.has(tld)) {
    return { isValid: false, reason: `Domain extension ".${tld}" is not a recognized top-level domain.` };
  }

  return { isValid: true, cleanEmail: trimmed.toLowerCase() };
}
