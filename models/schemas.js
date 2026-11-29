// LifeOS Unified Life Item Engine — Models & Schema Validation
// Provides complete validation, type-checking, normalization, and defaults for all 5 Life Item types.

import { isValidMinorAmount, MAX_SAFE_MINOR_AMOUNT } from '../utils/currencyRegistry.js';

export const LIFE_ITEM_TYPES = ['subscription', 'warranty', 'bill', 'insurance', 'document'];
export const LIFECYCLE_STATUSES = ['active', 'paused', 'cancelled', 'archived'];
export const BILLING_FREQUENCIES = ['one_time', 'monthly', 'quarterly', 'yearly'];
export const BILL_TYPES = ['utility', 'credit_card', 'rent', 'medical', 'tax', 'emi', 'other'];
export const INSURANCE_POLICY_TYPES = ['health', 'vehicle', 'life', 'home', 'travel', 'other'];
export const DOCUMENT_TYPES = ['id', 'contract', 'receipt', 'certificate', 'tax_form', 'other'];

/**
 * Generates a standard RFC4122 v4 UUID portably across environments.
 */
export function generateUUID() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Checks whether a string is a valid civil date in YYYY-MM-DD format.
 */
export function isValidCivilDate(dateStr) {
  if (typeof dateStr !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return false;

  const year = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const day = parseInt(match[3], 10);

  if (month < 1 || month > 12) return false;
  if (day < 1) return false;

  const daysInMonth = getDaysInMonth(year, month);
  return day <= daysInMonth;
}

/**
 * Returns number of days in a given year and month (1-based).
 */
export function getDaysInMonth(year, month) {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  const daysPerMonth = [31, isLeap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return daysPerMonth[month - 1];
}

/**
 * Validates a 3-letter uppercase ISO currency code.
 */
export function isValidCurrencyCode(code) {
  return typeof code === 'string' && /^[A-Za-z]{3}$/.test(code.trim());
}

/**
 * Validates common Life Item fields.
 */
export function validateCommonLifeItem(item = {}) {
  const errors = [];
  const normalized = {};

  // ID: generate if not supplied
  normalized.id = item.id ? String(item.id).trim() : generateUUID();
  if (!normalized.id) {
    errors.push('Item ID cannot be empty.');
  }

  // User ID: mandatory
  const rawUserId = item.user_id ?? item.userId;
  if (!rawUserId || typeof rawUserId !== 'string' || !rawUserId.trim()) {
    errors.push('user_id is required.');
  } else {
    normalized.user_id = rawUserId.trim();
  }

  // Type: mandatory, must be valid
  const rawType = item.type;
  if (!rawType || !LIFE_ITEM_TYPES.includes(rawType)) {
    errors.push(`Invalid type "${rawType}". Must be one of: ${LIFE_ITEM_TYPES.join(', ')}.`);
  } else {
    normalized.type = rawType;
  }

  // Title: mandatory string
  const rawTitle = item.title;
  if (!rawTitle || typeof rawTitle !== 'string' || !rawTitle.trim()) {
    errors.push('title is required and cannot be empty.');
  } else {
    normalized.title = rawTitle.trim();
  }

  // Category: optional string
  normalized.category = item.category ? String(item.category).trim() : null;

  // Brand identity: optional strings
  normalized.brand_name = item.brand_name ? String(item.brand_name).trim() : null;
  normalized.brand_domain = item.brand_domain ? String(item.brand_domain).trim().toLowerCase() : null;
  normalized.brand_logo_url = item.brand_logo_url ? String(item.brand_logo_url).trim() : null;
  normalized.brand_source = item.brand_source ? String(item.brand_source).trim() : null;

  // Notes: optional string
  normalized.notes = item.notes ? String(item.notes).trim() : null;

  // Lifecycle status: active, paused, cancelled, archived
  const rawStatus = item.lifecycle_status ?? item.lifecycleStatus ?? 'active';
  if (!LIFECYCLE_STATUSES.includes(rawStatus)) {
    errors.push(`Invalid lifecycle_status "${rawStatus}". Must be one of: ${LIFECYCLE_STATUSES.join(', ')}.`);
  } else {
    normalized.lifecycle_status = rawStatus;
  }

  // Flags: boolean/int
  const rawPinned = item.is_pinned ?? item.isPinned ?? 0;
  normalized.is_pinned = rawPinned ? 1 : 0;

  const rawArchived = item.is_archived ?? item.isArchived ?? 0;
  normalized.is_archived = rawArchived ? 1 : 0;

  return {
    isValid: errors.length === 0,
    errors,
    normalized,
  };
}

/**
 * Validates and normalizes Subscription details.
 */
export function validateSubscription(details = {}) {
  const errors = [];
  const normalized = {};

  normalized.provider = details.provider ? String(details.provider).trim() : null;
  normalized.plan_name = (details.plan_name ?? details.planName) ? String(details.plan_name ?? details.planName).trim() : null;

  // Price minor (optional, positive integer <= 10^12)
  const priceMinor = details.price_minor ?? details.priceMinor;
  if (priceMinor !== undefined && priceMinor !== null) {
    if (!isValidMinorAmount(priceMinor)) {
      errors.push(`price_minor must be a positive integer <= ${MAX_SAFE_MINOR_AMOUNT}.`);
    } else {
      normalized.price_minor = priceMinor;
    }
  } else {
    normalized.price_minor = null;
  }

  // Currency (3 letters, defaults to INR)
  const currency = details.currency ? String(details.currency).trim().toUpperCase() : 'INR';
  if (!isValidCurrencyCode(currency)) {
    errors.push(`Invalid currency code: "${currency}". Must be 3 alphabetic characters.`);
  } else {
    normalized.currency = currency;
  }

  // Billing frequency
  const frequency = details.billing_frequency ?? details.billingFrequency ?? 'monthly';
  if (!BILLING_FREQUENCIES.includes(frequency)) {
    errors.push(`Invalid billing_frequency "${frequency}". Must be one of: ${BILLING_FREQUENCIES.join(', ')}.`);
  } else {
    normalized.billing_frequency = frequency;
  }

  // Trial end date
  const trialEnd = details.trial_end_date ?? details.trialEndDate;
  if (trialEnd) {
    if (!isValidCivilDate(trialEnd)) {
      errors.push(`trial_end_date "${trialEnd}" must be a valid civil date in YYYY-MM-DD format.`);
    } else {
      normalized.trial_end_date = trialEnd.trim();
    }
  } else {
    normalized.trial_end_date = null;
  }

  // Auto renew
  const autoRenew = details.auto_renew ?? details.autoRenew ?? true;
  normalized.auto_renew = autoRenew ? 1 : 0;

  // Cancellation URL
  normalized.cancellation_url = (details.cancellation_url ?? details.cancellationUrl)
    ? String(details.cancellation_url ?? details.cancellationUrl).trim()
    : null;

  normalized.notes = details.notes ? String(details.notes).trim() : null;

  return {
    isValid: errors.length === 0,
    errors,
    normalized,
  };
}

/**
 * Validates and normalizes Warranty details.
 */
export function validateWarranty(details = {}) {
  const errors = [];
  const normalized = {};

  normalized.product_name = (details.product_name ?? details.productName)
    ? String(details.product_name ?? details.productName).trim()
    : null;
  normalized.manufacturer = details.manufacturer ? String(details.manufacturer).trim() : null;
  normalized.retailer = details.retailer ? String(details.retailer).trim() : null;

  // Purchase date: required
  const purchaseDate = details.purchase_date ?? details.purchaseDate;
  if (!purchaseDate || !isValidCivilDate(purchaseDate)) {
    errors.push('purchase_date is required and must be a valid civil date in YYYY-MM-DD format.');
  } else {
    normalized.purchase_date = String(purchaseDate).trim();
  }

  // Purchase price minor (optional, non-negative integer <= 10^12)
  const priceMinor = details.purchase_price_minor ?? details.purchasePriceMinor;
  if (priceMinor !== undefined && priceMinor !== null) {
    if (!isValidMinorAmount(priceMinor, { allowZero: true })) {
      errors.push(`purchase_price_minor must be a non-negative integer <= ${MAX_SAFE_MINOR_AMOUNT}.`);
    } else {
      normalized.purchase_price_minor = priceMinor;
    }
  } else {
    normalized.purchase_price_minor = null;
  }

  // Currency
  const currency = details.currency ? String(details.currency).trim().toUpperCase() : 'INR';
  if (!isValidCurrencyCode(currency)) {
    errors.push(`Invalid currency code: "${currency}". Must be 3 alphabetic characters.`);
  } else {
    normalized.currency = currency;
  }

  // Coverage duration months: positive integer
  const duration = details.coverage_duration_months ?? details.coverageDurationMonths;
  if (typeof duration !== 'number' || !Number.isInteger(duration) || duration <= 0) {
    errors.push('coverage_duration_months must be a positive integer greater than 0.');
  } else {
    normalized.coverage_duration_months = duration;
  }

  // Expiry date: required civil date
  const expiryDate = details.expiry_date ?? details.expiryDate;
  if (!expiryDate || !isValidCivilDate(expiryDate)) {
    errors.push('expiry_date is required and must be a valid civil date in YYYY-MM-DD format.');
  } else {
    normalized.expiry_date = String(expiryDate).trim();
    if (normalized.purchase_date && normalized.expiry_date < normalized.purchase_date) {
      errors.push('expiry_date cannot precede purchase_date.');
    }
  }

  normalized.invoice_reference = (details.invoice_reference ?? details.invoiceReference)
    ? String(details.invoice_reference ?? details.invoiceReference).trim()
    : null;
  normalized.serial_number = (details.serial_number ?? details.serialNumber)
    ? String(details.serial_number ?? details.serialNumber).trim()
    : null;
  normalized.notes = details.notes ? String(details.notes).trim() : null;

  return {
    isValid: errors.length === 0,
    errors,
    normalized,
  };
}

/**
 * Validates and normalizes Bill details.
 */
export function validateBill(details = {}) {
  const errors = [];
  const normalized = {};

  normalized.biller_name = (details.biller_name ?? details.billerName)
    ? String(details.biller_name ?? details.billerName).trim()
    : null;

  // Bill type
  const billType = details.bill_type ?? details.billType ?? 'utility';
  if (!BILL_TYPES.includes(billType)) {
    errors.push(`Invalid bill_type "${billType}". Must be one of: ${BILL_TYPES.join(', ')}.`);
  } else {
    normalized.bill_type = billType;
  }

  // Amount minor (optional for variable bills, positive integer <= 10^12)
  const amountMinor = details.amount_minor ?? details.amountMinor;
  if (amountMinor !== undefined && amountMinor !== null) {
    if (!isValidMinorAmount(amountMinor)) {
      errors.push(`amount_minor must be a positive integer <= ${MAX_SAFE_MINOR_AMOUNT}.`);
    } else {
      normalized.amount_minor = amountMinor;
    }
  } else {
    normalized.amount_minor = null;
  }

  // Currency
  const currency = details.currency ? String(details.currency).trim().toUpperCase() : 'INR';
  if (!isValidCurrencyCode(currency)) {
    errors.push(`Invalid currency code: "${currency}". Must be 3 alphabetic characters.`);
  } else {
    normalized.currency = currency;
  }

  // Flags
  const isVariable = details.is_variable_amount ?? details.isVariableAmount ?? false;
  normalized.is_variable_amount = isVariable ? 1 : 0;

  const isAutopay = details.is_autopay ?? details.isAutopay ?? false;
  normalized.is_autopay = isAutopay ? 1 : 0;

  normalized.payment_method_info = (details.payment_method_info ?? details.paymentMethodInfo)
    ? String(details.payment_method_info ?? details.paymentMethodInfo).trim()
    : null;

  // Late fee minor (optional non-negative integer)
  const lateFeeMinor = details.late_fee_minor ?? details.lateFeeMinor;
  if (lateFeeMinor !== undefined && lateFeeMinor !== null) {
    if (!isValidMinorAmount(lateFeeMinor, { allowZero: true })) {
      errors.push(`late_fee_minor must be a non-negative integer <= ${MAX_SAFE_MINOR_AMOUNT}.`);
    } else {
      normalized.late_fee_minor = lateFeeMinor;
    }
  } else {
    normalized.late_fee_minor = null;
  }

  normalized.account_number_masked = (details.account_number_masked ?? details.accountNumberMasked)
    ? String(details.account_number_masked ?? details.accountNumberMasked).trim()
    : null;

  return {
    isValid: errors.length === 0,
    errors,
    normalized,
  };
}

/**
 * Validates and normalizes Insurance details.
 */
export function validateInsurance(details = {}) {
  const errors = [];
  const normalized = {};

  // Provider: required
  const provider = details.provider;
  if (!provider || typeof provider !== 'string' || !provider.trim()) {
    errors.push('provider is required for insurance.');
  } else {
    normalized.provider = provider.trim();
  }

  normalized.policy_number = (details.policy_number ?? details.policyNumber)
    ? String(details.policy_number ?? details.policyNumber).trim()
    : null;

  // Policy type
  const policyType = details.policy_type ?? details.policyType ?? 'other';
  if (!INSURANCE_POLICY_TYPES.includes(policyType)) {
    errors.push(`Invalid policy_type "${policyType}". Must be one of: ${INSURANCE_POLICY_TYPES.join(', ')}.`);
  } else {
    normalized.policy_type = policyType;
  }

  // Premium amount minor (optional positive integer)
  const premiumMinor = details.premium_amount_minor ?? details.premiumAmountMinor;
  if (premiumMinor !== undefined && premiumMinor !== null) {
    if (!isValidMinorAmount(premiumMinor)) {
      errors.push(`premium_amount_minor must be a positive integer <= ${MAX_SAFE_MINOR_AMOUNT}.`);
    } else {
      normalized.premium_amount_minor = premiumMinor;
    }
  } else {
    normalized.premium_amount_minor = null;
  }

  // Premium currency
  const premiumCurrency = (details.premium_currency ?? details.premiumCurrency)
    ? String(details.premium_currency ?? details.premiumCurrency).trim().toUpperCase()
    : 'INR';
  if (!isValidCurrencyCode(premiumCurrency)) {
    errors.push(`Invalid premium_currency: "${premiumCurrency}".`);
  } else {
    normalized.premium_currency = premiumCurrency;
  }

  // Coverage amount minor (optional positive integer)
  const coverageMinor = details.coverage_amount_minor ?? details.coverageAmountMinor;
  if (coverageMinor !== undefined && coverageMinor !== null) {
    if (!isValidMinorAmount(coverageMinor)) {
      errors.push(`coverage_amount_minor must be a positive integer <= ${MAX_SAFE_MINOR_AMOUNT}.`);
    } else {
      normalized.coverage_amount_minor = coverageMinor;
    }
  } else {
    normalized.coverage_amount_minor = null;
  }

  // Coverage currency
  const coverageCurrency = (details.coverage_currency ?? details.coverageCurrency)
    ? String(details.coverage_currency ?? details.coverageCurrency).trim().toUpperCase()
    : 'INR';
  if (!isValidCurrencyCode(coverageCurrency)) {
    errors.push(`Invalid coverage_currency: "${coverageCurrency}".`);
  } else {
    normalized.coverage_currency = coverageCurrency;
  }

  // Coverage start date: required
  const startDate = details.coverage_start_date ?? details.coverageStartDate;
  if (!startDate || !isValidCivilDate(startDate)) {
    errors.push('coverage_start_date is required and must be a valid civil date in YYYY-MM-DD format.');
  } else {
    normalized.coverage_start_date = String(startDate).trim();
  }

  // Coverage end date: required
  const endDate = details.coverage_end_date ?? details.coverageEndDate;
  if (!endDate || !isValidCivilDate(endDate)) {
    errors.push('coverage_end_date is required and must be a valid civil date in YYYY-MM-DD format.');
  } else {
    normalized.coverage_end_date = String(endDate).trim();
    if (normalized.coverage_start_date && normalized.coverage_end_date < normalized.coverage_start_date) {
      errors.push('coverage_end_date cannot precede coverage_start_date.');
    }
  }

  normalized.policy_document_ref = (details.policy_document_ref ?? details.policyDocumentRef)
    ? String(details.policy_document_ref ?? details.policyDocumentRef).trim()
    : null;

  return {
    isValid: errors.length === 0,
    errors,
    normalized,
  };
}

/**
 * Validates and normalizes Document details.
 */
export function validateDocument(details = {}) {
  const errors = [];
  const normalized = {};

  // Document type
  const docType = details.document_type ?? details.documentType ?? 'other';
  if (!DOCUMENT_TYPES.includes(docType)) {
    errors.push(`Invalid document_type "${docType}". Must be one of: ${DOCUMENT_TYPES.join(', ')}.`);
  } else {
    normalized.document_type = docType;
  }

  normalized.issuer = details.issuer ? String(details.issuer).trim() : null;
  normalized.document_number_masked = (details.document_number_masked ?? details.documentNumberMasked)
    ? String(details.document_number_masked ?? details.documentNumberMasked).trim()
    : null;

  // Issue date (optional civil date)
  const issueDate = details.issue_date ?? details.issueDate;
  if (issueDate) {
    if (!isValidCivilDate(issueDate)) {
      errors.push(`issue_date "${issueDate}" must be a valid civil date in YYYY-MM-DD format.`);
    } else {
      normalized.issue_date = String(issueDate).trim();
    }
  } else {
    normalized.issue_date = null;
  }

  // Expiry date (optional civil date)
  const expiryDate = details.expiry_date ?? details.expiryDate;
  if (expiryDate) {
    if (!isValidCivilDate(expiryDate)) {
      errors.push(`expiry_date "${expiryDate}" must be a valid civil date in YYYY-MM-DD format.`);
    } else {
      normalized.expiry_date = String(expiryDate).trim();
      if (normalized.issue_date && normalized.expiry_date < normalized.issue_date) {
        errors.push('expiry_date cannot precede issue_date.');
      }
    }
  } else {
    normalized.expiry_date = null;
  }

  normalized.storage_path = (details.storage_path ?? details.storagePath)
    ? String(details.storage_path ?? details.storagePath).trim()
    : null;

  // JSON envelopes
  const encEnvelope = details.encryption_envelope_json ?? details.encryptionEnvelopeJson;
  normalized.encryption_envelope_json = encEnvelope ?? null;

  const metadata = details.metadata_json ?? details.metadataJson;
  normalized.metadata_json = metadata ?? null;

  return {
    isValid: errors.length === 0,
    errors,
    normalized,
  };
}

/**
 * Master validation entrypoint: validates both core item and extension details.
 */
export function validateLifeItem(item = {}, details = {}) {
  const common = validateCommonLifeItem(item);
  let detailErrors = [];
  let normalizedDetails = {};

  const type = common.normalized.type || item.type;
  if (type && LIFE_ITEM_TYPES.includes(type)) {
    let detailResult;
    switch (type) {
      case 'subscription':
        detailResult = validateSubscription(details);
        break;
      case 'warranty':
        detailResult = validateWarranty(details);
        break;
      case 'bill':
        detailResult = validateBill(details);
        break;
      case 'insurance':
        detailResult = validateInsurance(details);
        break;
      case 'document':
        detailResult = validateDocument(details);
        break;
    }
    if (detailResult) {
      detailErrors = detailResult.errors;
      normalizedDetails = detailResult.normalized;
    }
  }

  const allErrors = [...common.errors, ...detailErrors];

  return {
    isValid: allErrors.length === 0,
    errors: allErrors,
    normalizedItem: common.normalized,
    normalizedDetails,
  };
}
