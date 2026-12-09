import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { initDatabase } from '../db/database';
import * as itemRepo from '../db/itemRepository';
import * as itemService from '../services/itemService';
import * as scheduleService from '../services/scheduleService';
import * as paymentService from '../services/paymentService';
import { resolveBrandSync } from '../services/brandService';
import { formatMinorCurrency, formatCompactMinorCurrency, toMajorUnits, getCurrencySymbol } from '../utils/currencyRegistry';
import { todayCivil, addDays, parseCivilDate, daysBetween } from '../utils/scheduleCalculator';
import { getCountryByCode } from '../utils/countryData';
import { useAuth } from './AuthContext';

const ItemContext = createContext(null);

const DEFAULT_FALLBACK_USER_ID = '00000000-0000-0000-0000-000000000001';

export function ItemProvider({ children }) {
  const { user } = useAuth() || {};
  // Strictly scope to authenticated user ID; do not silently leak previous account's records
  const currentUserId = user?.id || null;

  const [db, setDb] = useState(null);
  const [items, setItems] = useState([]);
  const [occurrences, setOccurrences] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Regional Currency Preferences (Persisted per authenticated user)
  const [accountCurrency, setAccountCurrencyState] = useState('INR');
  const [accountRegion, setAccountRegionState] = useState('IN');

  useEffect(() => {
    let isMounted = true;
    async function loadPreferences() {
      try {
        let savedCurrency = await AsyncStorage.getItem(`@lifeos_user_currency_${currentUserId}`);
        let savedRegion = await AsyncStorage.getItem(`@lifeos_user_region_${currentUserId}`);
        if (!savedCurrency && user?.user_metadata?.default_currency) {
          savedCurrency = user.user_metadata.default_currency;
        }
        if (!savedRegion && user?.user_metadata?.country_code) {
          savedRegion = user.user_metadata.country_code;
        }
        if (isMounted) {
          if (savedCurrency) setAccountCurrencyState(savedCurrency.toUpperCase());
          if (savedRegion) setAccountRegionState(savedRegion.toUpperCase());
        }
      } catch (err) {
        console.warn('[ItemContext] Error loading user currency preferences:', err);
      }
    }
    loadPreferences();
    return () => { isMounted = false; };
  }, [currentUserId, user]);

  const setAccountCurrency = async (curr) => {
    const upper = (curr || 'INR').toUpperCase();
    setAccountCurrencyState(upper);
    await AsyncStorage.setItem(`@lifeos_user_currency_${currentUserId}`, upper);
  };

  const setAccountRegion = async (reg, explicitCurrency = null) => {
    const upper = (reg || 'IN').toUpperCase();
    const cObj = getCountryByCode(upper);
    const resolvedCurrency = (explicitCurrency || cObj?.currency || (upper === 'US' ? 'USD' : 'INR')).toUpperCase();
    setAccountRegionState(upper);
    setAccountCurrencyState(resolvedCurrency);
    await AsyncStorage.setItem(`@lifeos_user_region_${currentUserId}`, upper);
    await AsyncStorage.setItem(`@lifeos_user_currency_${currentUserId}`, resolvedCurrency);
    if (cObj?.name) {
      await AsyncStorage.setItem(`@lifeos_user_country_${currentUserId}`, cObj.name);
    }
  };

  // Initialize SQLite database and load user data (Isolated strictly per authenticated user)
  useEffect(() => {
    let isMounted = true;
    async function setup() {
      try {
        setLoading(true);
        // Clear previous user's in-memory collections immediately to prevent cross-account data leakage
        setItems([]);
        setOccurrences([]);
        setPayments([]);

        if (!currentUserId) {
          if (isMounted) setLoading(false);
          return;
        }

        const database = await initDatabase({ dbName: 'lifeos.db' });
        if (!isMounted) return;
        setDb(database);

        await fetchAll(database, currentUserId);
      } catch (err) {
        console.warn('[ItemContext] DB init error:', err);
        if (isMounted) setError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    setup();
    return () => {
      isMounted = false;
    };
  }, [currentUserId]);

  const clearUserData = useCallback(() => {
    setItems([]);
    setOccurrences([]);
    setPayments([]);
    setLoading(false);
  }, []);

  const fetchAll = async (database, userId) => {
    try {
      const dbInstance = database || db;
      const uid = userId || currentUserId;
      if (!dbInstance) return;

      const loadedItems = await itemService.getItems(dbInstance, uid, { isDeleted: false, isArchived: false });
      const safeItems = Array.isArray(loadedItems) ? loadedItems : [];
      setItems(safeItems);

      // Self-healing: ensure all active items have an active schedule and rolling occurrences in SQLite
      for (const it of safeItems) {
        if (it.lifecycle_status === 'active') {
          try {
            let activeSchedule = await scheduleService.getActiveSchedule(dbInstance, it.id, uid);
            if (!activeSchedule) {
              const detail = it.details || {};
              const freq = detail.billing_frequency || (it.type === 'insurance' ? 'yearly' : (it.type === 'warranty' || it.type === 'document' ? 'one_time' : 'monthly'));
              const sDate = detail.next_payment_date || detail.trial_end_date || detail.due_date || detail.purchase_date || todayCivil();
              const schId = await scheduleService.createSchedule(dbInstance, {
                itemId: it.id,
                userId: uid,
                frequency: ['one_time', 'monthly', 'quarterly', 'yearly'].includes(freq) ? freq : 'monthly',
                intervalCount: 1,
                anchorDay: parseCivilDate(sDate).day,
                startDate: sDate,
                nextDueDate: sDate,
              });
              await scheduleService.generateOccurrences(dbInstance, schId, uid);
            } else {
              await scheduleService.generateOccurrences(dbInstance, activeSchedule.id, uid);
            }
          } catch (itemErr) {
            console.warn('[ItemContext] Error generating occurrences for item:', it.id, itemErr);
          }
        }
      }

      // Query occurrences (both open and completed for full calendar, history and status badges)
      const loadedOccurrences = await itemRepo.getOccurrences(dbInstance, uid, {
        limit: 200,
      });
      setOccurrences(Array.isArray(loadedOccurrences) ? loadedOccurrences : []);

      // Query transactions/payments ledger (immutable succeeded payments & refunds)
      const loadedPayments = await paymentService.getUserPayments(dbInstance, uid, {
        limit: 200,
      });
      setPayments(Array.isArray(loadedPayments) ? loadedPayments : []);
    } catch (err) {
      console.warn('[ItemContext] Error loading items from SQLite:', err);
      setError(err.message);
      setItems([]);
      setOccurrences([]);
      setPayments([]);
    }
  };

  const refreshItems = useCallback(async () => {
    if (db) {
      setLoading(true);
      await fetchAll(db, currentUserId);
      setLoading(false);
    }
  }, [db, currentUserId]);

  const addItem = async ({
    type,
    title,
    price,
    currency,
    frequency = 'monthly',
    nextPaymentDate,
    notes,
    brand = null,
    extra = {},
  }) => {
    if (!db) throw new Error('Database not initialized');

    // Default to the user's account preference if not provided
    const itemCurrency = (currency || accountCurrency || 'INR').toUpperCase();

    // 1. Sanitize & parse minor amount
    const cleanPrice = typeof price === 'string' ? price.replace(/[^0-9.]/g, '') : String(price || '');
    const parsedPrice = parseFloat(cleanPrice);
    const priceMinor = !isNaN(parsedPrice) && parsedPrice > 0 ? Math.round(parsedPrice * 100) : null;

    // 2. Map types cleanly (e.g. emi -> bill)
    const effectiveType = type === 'emi' ? 'bill' : type;

    // 3. Ensure valid civil date
    let effectiveDate = nextPaymentDate;
    if (effectiveDate && !/^\d{4}-\d{2}-\d{2}$/.test(String(effectiveDate).trim())) {
      const match = /^(\d{2})-(\d{2})-(\d{4})$/.exec(String(effectiveDate).trim());
      if (match) {
        effectiveDate = `${match[3]}-${match[2]}-${match[1]}`;
      } else {
        effectiveDate = todayCivil();
      }
    } else if (!effectiveDate) {
      effectiveDate = todayCivil();
    }

    const resolvedBrand = brand || resolveBrandSync(title);

    const coreFields = {
      title,
      notes: notes || null,
      category: effectiveType,
      brand_name: resolvedBrand?.brandName || null,
      brand_domain: resolvedBrand?.brandDomain || null,
      brand_logo_url: resolvedBrand?.brandLogoUrl || null,
      brand_source: resolvedBrand?.brandSource || 'none',
    };

    let typeFields = {};
    if (effectiveType === 'subscription') {
      typeFields = {
        price_minor: priceMinor,
        currency: itemCurrency,
        billing_frequency: ['one_time', 'monthly', 'quarterly', 'yearly'].includes(frequency) ? frequency : 'monthly',
        plan_name: extra.planName || title || 'Standard',
        notes: notes || null,
      };
    } else if (effectiveType === 'bill') {
      typeFields = {
        amount_minor: priceMinor,
        currency: itemCurrency,
        bill_type: type === 'emi' ? 'emi' : (extra.billType || 'utility'),
        due_day_of_month: extra.dueDay || parseCivilDate(effectiveDate).day,
        is_autopay: extra.isAutopay ? 1 : 0,
      };
    } else if (effectiveType === 'warranty') {
      typeFields = {
        product_name: title,
        purchase_date: extra.purchaseDate || effectiveDate,
        coverage_duration_months: extra.durationMonths || 12,
        expiry_date: extra.expiryDate || addDays(effectiveDate, 365),
      };
    } else if (effectiveType === 'insurance') {
      const insStartDate = extra.startDate || extra.coverageStartDate || effectiveDate;
      const insEndDate = extra.endDate || extra.coverageEndDate || addDays(effectiveDate, 365);
      typeFields = {
        provider: extra.provider || title,
        policy_type: ['health', 'vehicle', 'life', 'home', 'travel', 'other'].includes(extra.policyType) ? extra.policyType : 'home',
        premium_amount_minor: priceMinor,
        premium_currency: itemCurrency,
        coverage_start_date: insStartDate,
        coverage_end_date: insEndDate,
      };
    } else if (effectiveType === 'document') {
      typeFields = {
        document_type_id: extra.documentType || 'id',
        document_number: extra.docNumber || null,
        expiry_date: extra.expiryDate || null,
      };
    }

    const normalizedFreq = ['one_time', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'].includes(frequency)
      ? frequency
      : (frequency === 'one-time' ? 'one_time' : 'monthly');

    const dbFreq = ['one_time', 'monthly', 'quarterly', 'yearly'].includes(normalizedFreq)
      ? normalizedFreq
      : 'monthly';

    const scheduleFields = {
      frequency: dbFreq,
      intervalCount: 1,
      anchorDay: parseCivilDate(effectiveDate).day,
      startDate: effectiveDate,
      nextDueDate: effectiveDate,
      nominalAmountMinor: priceMinor || 0,
      currency: itemCurrency,
    };

    const created = await itemService.createItem(
      db,
      { ...coreFields, type: effectiveType, userId: currentUserId },
      typeFields,
      scheduleFields
    );
    await fetchAll(db, currentUserId);
    return created;
  };

  const updateItem = async (id, itemUpdates = {}, detailUpdates = {}) => {
    if (!db) return;
    const normalizedUpdates = { ...itemUpdates };
    if (normalizedUpdates.title && normalizedUpdates.brand_domain === undefined) {
      const syncBrand = resolveBrandSync(normalizedUpdates.title);
      normalizedUpdates.brand_name = syncBrand.brandName;
      normalizedUpdates.brand_domain = syncBrand.brandDomain;
      normalizedUpdates.brand_logo_url = syncBrand.brandLogoUrl;
      normalizedUpdates.brand_source = syncBrand.brandSource;
    }
    const updated = await itemService.updateItem(db, id, currentUserId, normalizedUpdates, detailUpdates);
    await fetchAll(db, currentUserId);
    return updated;
  };

  const deleteItem = async (id) => {
    if (!db) return;
    await itemService.deleteItem(db, id, currentUserId);
    await fetchAll(db, currentUserId);
  };

  const markPaid = async (occurrenceId, amountMinor, itemId, currency = 'INR') => {
    if (!db) throw new Error('Database not initialized');
    try {
      let resolvedMinor = amountMinor;
      let resolvedCurrency = currency;
      let resolvedItemId = itemId;

      if (occurrenceId) {
        const occ = occurrences.find((o) => (o.occurrence_id || o.id) === occurrenceId);
        if (occ) {
          if (!resolvedMinor) {
            resolvedMinor = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 100;
          }
          if (!resolvedCurrency) {
            resolvedCurrency = occ.currency || accountCurrency || 'INR';
          }
          if (!resolvedItemId) {
            resolvedItemId = occ.item_id;
          }
        }
      }

      await paymentService.recordPayment(db, occurrenceId || null, currentUserId, {
        itemId: resolvedItemId || null,
        amountMinor: resolvedMinor || 100,
        currency: resolvedCurrency || accountCurrency || 'INR',
        status: 'succeeded',
        paymentMethod: 'app_manual',
        notes: 'Marked paid from LifeOS app',
      });

      await fetchAll(db, currentUserId);
    } catch (err) {
      console.warn('[ItemContext] Error recording payment:', err);
      throw err;
    }
  };

  const recordRefund = async (originalPaymentId, amountMinor, notes = 'Refund recorded from LifeOS') => {
    if (!db) throw new Error('Database not initialized');
    try {
      await paymentService.recordRefund(db, originalPaymentId, currentUserId, {
        amountMinor,
        status: 'succeeded',
        notes,
      });
      await fetchAll(db, currentUserId);
    } catch (err) {
      console.warn('[ItemContext] Error recording refund:', err);
      throw err;
    }
  };

  // Optional development-only demo seeder (never called automatically)
  const seedDemoData = async (database, userId) => {
    const dbInst = database || db;
    const uid = userId || currentUserId;
    if (!dbInst) return;

    try {
      await itemService.createItem(
        dbInst,
        { userId: uid, title: 'Spotify Family', type: 'subscription', category: 'subscription', notes: 'Monthly family music plan' },
        { price_minor: 1799, currency: 'USD', billing_frequency: 'monthly', plan_name: 'Family' },
        { frequency: 'monthly', startDate: todayCivil(), nominalAmountMinor: 1799, currency: 'USD' }
      );

      await itemService.createItem(
        dbInst,
        { userId: uid, title: 'Electricity bill', type: 'bill', category: 'bill', notes: 'City power & electric utility' },
        { bill_type: 'utility', amount_minor: 8640, currency: 'USD', is_autopay: 1, due_day_of_month: 6 },
        { frequency: 'monthly', startDate: addDays(todayCivil(), 2), nominalAmountMinor: 8640, currency: 'USD' }
      );

      await itemService.createItem(
        dbInst,
        { userId: uid, title: 'Home insurance', type: 'insurance', category: 'insurance', notes: 'Annual home policy renewal' },
        { provider: 'Allianz', policy_type: 'home', premium_amount_minor: 14200, premium_currency: 'USD', coverage_start_date: todayCivil(), coverage_end_date: addDays(todayCivil(), 365) },
        { frequency: 'yearly', startDate: addDays(todayCivil(), 4), nominalAmountMinor: 14200, currency: 'USD' }
      );

      await itemService.createItem(
        dbInst,
        { userId: uid, title: 'MacBook Pro', type: 'warranty', category: 'warranty', notes: 'AppleCare+ Coverage' },
        { product_name: 'MacBook Pro 16', purchase_date: todayCivil(), coverage_duration_months: 24, expiry_date: addDays(todayCivil(), 730) },
        null
      );

      await fetchAll(dbInst, uid);
    } catch (e) {
      console.warn('[ItemContext] Demo seed error:', e);
    }
  };

  /* =====================================================
     REAL METRICS & DATA PROJECTIONS (Computed from SQLite)
  ===================================================== */

  // Primary user currency (Derived from explicit user account preference)
  const primaryCurrency = useMemo(() => {
    return accountCurrency || 'INR';
  }, [accountCurrency]);

  // All open unpaid occurrences (sorted strictly chronologically)
  const unpaidOccurrences = useMemo(() => {
    return (occurrences || [])
      .filter(
        (occ) =>
          occ.lifecycle_status === 'open' &&
          occ.settlement_status !== 'paid' &&
          occ.settlement_status !== 'overpaid'
      )
      .sort((a, b) => a.due_date.localeCompare(b.due_date));
  }, [occurrences]);

  // Metric 1: Monthly recurring commitments grouped by currency (Never mixed)
  const monthlyCommitmentsByCurrency = useMemo(() => {
    const byCurr = {};
    for (const it of items) {
      if (it.is_archived || it.is_deleted || it.lifecycle_status === 'paused' || it.lifecycle_status === 'cancelled') {
        continue;
      }
      const minor = it.price_minor || it.amount_minor || it.premium_minor
        || it.details?.price_minor || it.details?.amount_minor || it.details?.premium_amount_minor || 0;
      let freq = it.billing_frequency || it.payment_frequency
        || it.details?.billing_frequency || it.details?.payment_frequency;
      if (!freq) {
        freq = it.type === 'insurance' ? 'yearly' : (it.type === 'warranty' || it.type === 'document') ? 'one_time' : 'monthly';
      }

      let monthlyMinor = 0;
      if (freq === 'monthly') monthlyMinor = minor;
      else if (freq === 'yearly') monthlyMinor = Math.round(minor / 12);
      else if (freq === 'quarterly') monthlyMinor = Math.round(minor / 3);

      if (monthlyMinor > 0) {
        const c = (it.currency || it.details?.currency || primaryCurrency).toUpperCase();
        if (!byCurr[c]) byCurr[c] = { minor: 0, count: 0, currency: c };
        byCurr[c].minor += monthlyMinor;
        byCurr[c].count += 1;
      }
    }
    for (const c of Object.keys(byCurr)) {
      byCurr[c].total = toMajorUnits(byCurr[c].minor, c);
      byCurr[c].formatted = formatMinorCurrency(byCurr[c].minor, c);
    }
    return byCurr;
  }, [items, primaryCurrency]);

  const monthlyCommitmentsMinor = useMemo(() => {
    const entry = monthlyCommitmentsByCurrency[primaryCurrency];
    return entry ? entry.minor : 0;
  }, [monthlyCommitmentsByCurrency, primaryCurrency]);

  const monthlyCommitmentsTotal = useMemo(() => {
    return toMajorUnits(monthlyCommitmentsMinor, primaryCurrency);
  }, [monthlyCommitmentsMinor, primaryCurrency]);

  const monthlyCommitmentsFormatted = useMemo(() => {
    const entries = Object.values(monthlyCommitmentsByCurrency);
    if (entries.length === 0) return formatMinorCurrency(0, primaryCurrency);
    // Display individual currency totals cleanly separated (e.g. "₹299.00 · $19.99")
    return entries.map((e) => e.formatted).join(' · ');
  }, [monthlyCommitmentsByCurrency, primaryCurrency]);

  const monthlyCommitmentsFormattedCompact = useMemo(() => {
    const entries = Object.values(monthlyCommitmentsByCurrency);
    if (entries.length === 0) return formatCompactMinorCurrency(0, primaryCurrency);
    return entries.map((e) => formatCompactMinorCurrency(e.minor, e.currency)).join(' · ');
  }, [monthlyCommitmentsByCurrency, primaryCurrency]);

  // Metric 2: Upcoming 30-Day Dues grouped by currency (Calculated separately)
  const upcoming30DaysOccurrences = useMemo(() => {
    const today = todayCivil();
    const end30 = addDays(today, 30);
    return unpaidOccurrences.filter(
      (occ) => occ.due_date >= today && occ.due_date <= end30
    );
  }, [unpaidOccurrences]);

  const upcoming30DaysByCurrency = useMemo(() => {
    const today = todayCivil();
    const end30 = addDays(today, 30);
    const byCurr = {};

    for (const occ of unpaidOccurrences) {
      if (occ.due_date >= today && occ.due_date <= end30) {
        const bal = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
        const c = (occ.currency || primaryCurrency).toUpperCase();
        if (!byCurr[c]) byCurr[c] = { minor: 0, count: 0, currency: c };
        byCurr[c].minor += bal;
        byCurr[c].count += 1;
      }
    }
    for (const c of Object.keys(byCurr)) {
      byCurr[c].total = toMajorUnits(byCurr[c].minor, c);
      byCurr[c].formatted = formatMinorCurrency(byCurr[c].minor, c);
    }
    return byCurr;
  }, [unpaidOccurrences, primaryCurrency]);

  const upcoming30DaysMinor = useMemo(() => {
    const entry = upcoming30DaysByCurrency[primaryCurrency];
    return entry ? entry.minor : 0;
  }, [upcoming30DaysByCurrency, primaryCurrency]);

  const upcoming30DaysTotal = useMemo(() => {
    return toMajorUnits(upcoming30DaysMinor, primaryCurrency);
  }, [upcoming30DaysMinor, primaryCurrency]);

  const upcoming30DaysFormatted = useMemo(() => {
    const entries = Object.values(upcoming30DaysByCurrency);
    if (entries.length === 0) return formatMinorCurrency(0, primaryCurrency);
    return entries.map((e) => e.formatted).join(' · ');
  }, [upcoming30DaysByCurrency, primaryCurrency]);

  const upcoming30DaysFormattedCompact = useMemo(() => {
    const entries = Object.values(upcoming30DaysByCurrency);
    if (entries.length === 0) return formatCompactMinorCurrency(0, primaryCurrency);
    return entries.map((e) => formatCompactMinorCurrency(e.minor, e.currency)).join(' · ');
  }, [upcoming30DaysByCurrency, primaryCurrency]);

  const upcoming30DaysCount = upcoming30DaysOccurrences.length;

  // Real "Up Next" Item: Earliest pending unpaid occurrence
  const upNextItem = useMemo(() => {
    if (unpaidOccurrences.length === 0) return null;
    const occ = unpaidOccurrences[0];
    const parentItem = items.find((it) => it.id === occ.item_id) || null;

    const nominalMinor = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
    const curr = occ.currency || parentItem?.currency || primaryCurrency;
    const diff = daysBetween(todayCivil(), occ.due_date);

    let dueText = '';
    if (diff === 0) {
      dueText = 'Due today';
    } else if (diff === 1) {
      dueText = 'Due tomorrow';
    } else if (diff > 1 && diff <= 6) {
      dueText = `Due in ${diff} days`;
    } else if (diff < 0) {
      dueText = `Overdue by ${Math.abs(diff)}d`;
    } else {
      const parsed = parseCivilDate(occ.due_date);
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      dueText = `Due ${monthNames[parsed.month - 1]} ${parsed.day}`;
    }

    let subtitle = '';
    if (occ.item_type === 'subscription') {
      subtitle = parentItem?.details?.plan_name ? `${parentItem.details.plan_name} plan` : 'Monthly subscription';
    } else if (occ.item_type === 'bill') {
      subtitle = parentItem?.details?.bill_type ? `${parentItem.details.bill_type} bill` : 'Bill obligation';
    } else if (occ.item_type === 'insurance') {
      subtitle = parentItem?.details?.provider ? `${parentItem.details.provider} policy` : 'Insurance renewal';
    } else if (occ.item_type === 'warranty') {
      subtitle = 'Warranty expiration';
    } else {
      subtitle = parentItem?.notes || 'Active obligation';
    }

    return {
      id: occ.occurrence_id || occ.id,
      occurrenceId: occ.occurrence_id || occ.id,
      itemId: occ.item_id,
      title: occ.item_title || parentItem?.title || 'Upcoming obligation',
      type: occ.item_type || parentItem?.type || 'subscription',
      subtitle,
      nominalAmountMinor: nominalMinor,
      currency: curr,
      amountFormatted: formatMinorCurrency(nominalMinor, curr),
      dueDate: occ.due_date,
      dueText,
      item: parentItem,
    };
  }, [unpaidOccurrences, items, primaryCurrency]);

  // Real "This Week" Items: Occurrences in the next 7 days
  const thisWeekItems = useMemo(() => {
    const today = todayCivil();
    const end7 = addDays(today, 7);
    const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

    return unpaidOccurrences
      .filter((occ) => occ.due_date >= today && occ.due_date <= end7)
      .map((occ) => {
        const parentItem = items.find((it) => it.id === occ.item_id) || null;
        const parsed = parseCivilDate(occ.due_date);
        const jsDate = new Date(parsed.year, parsed.month - 1, parsed.day);
        const dayOfWeek = dayNames[jsDate.getDay()];
        const dayNumber = String(parsed.day).padStart(2, '0');
        const nominalMinor = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
        const curr = occ.currency || parentItem?.currency || primaryCurrency;
        const formattedAmount = formatMinorCurrency(nominalMinor, curr);

        let meta = '';
        if (occ.item_type === 'bill' && parentItem?.details?.is_autopay) {
          meta = `Auto-pay · ${formattedAmount}`;
        } else if (nominalMinor > 0) {
          meta = `Due · ${formattedAmount}`;
        } else {
          meta = parentItem?.notes || 'Scheduled';
        }

        return {
          id: occ.occurrence_id || occ.id,
          occurrenceId: occ.occurrence_id || occ.id,
          itemId: occ.item_id,
          title: occ.item_title || parentItem?.title || 'Scheduled task',
          type: occ.item_type || parentItem?.type || 'subscription',
          dueDate: occ.due_date,
          dayNumber,
          dayOfWeek,
          meta,
          amountFormatted: formattedAmount,
          item: parentItem,
        };
      });
  }, [unpaidOccurrences, items, primaryCurrency]);

  // Derived Due Soon vs. Everything Else collections for Items Screen
  const dueSoonItems = useMemo(() => {
    if (!items || items.length === 0) return [];
    const today = todayCivil();
    const end14 = addDays(today, 14);
    const dueSoonMap = new Map();

    for (const occ of unpaidOccurrences) {
      if (occ.due_date >= today && occ.due_date <= end14 && !dueSoonMap.has(occ.item_id)) {
        dueSoonMap.set(occ.item_id, occ);
      }
    }

    return items
      .filter((it) => dueSoonMap.has(it.id))
      .map((it) => {
        const occ = dueSoonMap.get(it.id);
        const minor = occ?.outstanding_balance_minor ?? occ?.nominal_amount_minor
          ?? it.price_minor ?? it.amount_minor ?? it.details?.price_minor ?? it.details?.amount_minor ?? 0;
        const curr = occ?.currency || it.currency || it.details?.currency || primaryCurrency;
        const diff = occ ? daysBetween(today, occ.due_date) : 0;
        const dueText = diff === 0 ? 'Due today' : diff === 1 ? 'Due tomorrow' : `Due in ${diff}d`;

        return {
          ...it,
          dueText,
          amountFormatted: minor > 0 ? formatMinorCurrency(minor, curr) : '',
        };
      });
  }, [items, unpaidOccurrences, primaryCurrency]);

  const everythingElseItems = useMemo(() => {
    if (!items || items.length === 0) return [];
    const today = todayCivil();
    const end14 = addDays(today, 14);
    const dueSoonIds = new Set(
      unpaidOccurrences
        .filter((occ) => occ.due_date >= today && occ.due_date <= end14)
        .map((occ) => occ.item_id)
    );

    return items
      .filter((it) => !dueSoonIds.has(it.id))
      .map((it) => {
        const occ = unpaidOccurrences.find((o) => o.item_id === it.id);
        const minor = it.price_minor || it.amount_minor || it.premium_minor
          || it.details?.price_minor || it.details?.amount_minor || it.details?.premium_amount_minor || 0;
        const curr = it.currency || it.details?.currency || primaryCurrency;

        let dueText = 'Active';
        if (occ) {
          dueText = `Due ${occ.due_date}`;
        } else if (it.type === 'warranty') {
          dueText = it.details?.expiry_date ? `Expires ${it.details.expiry_date}` : 'Active coverage';
        }

        return {
          ...it,
          dueText,
          amountFormatted: minor > 0 ? formatMinorCurrency(minor, curr) : '',
        };
      });
  }, [items, unpaidOccurrences, primaryCurrency]);

  // Real Category Breakdown computed from active database items
  const categoryBreakdown = useMemo(() => {
    const totals = items.reduce((acc, it) => {
      const minor = it.price_minor || it.amount_minor || it.premium_minor
        || it.details?.price_minor || it.details?.amount_minor || it.details?.premium_amount_minor || 0;
      const cat = it.type === 'bill' || it.category === 'bill' ? 'Housing & bills'
        : it.type === 'subscription' ? 'Subscriptions'
        : it.type === 'emi' || (it.details?.bill_type === 'loan') ? 'Loans & EMI'
        : 'Housing & bills';
      acc[cat] = (acc[cat] || 0) + minor;
      return acc;
    }, {});

    const totalMinor = Object.values(totals).reduce((a, b) => a + b, 0);

    return [
      {
        label: 'Housing & bills',
        amount: formatMinorCurrency(totals['Housing & bills'] || 0, primaryCurrency),
        percent: totalMinor > 0 ? `${Math.round(((totals['Housing & bills'] || 0) / totalMinor) * 100)}%` : '0%',
        color: '#1658F4',
      },
      {
        label: 'Loans & EMI',
        amount: formatMinorCurrency(totals['Loans & EMI'] || 0, primaryCurrency),
        percent: totalMinor > 0 ? `${Math.round(((totals['Loans & EMI'] || 0) / totalMinor) * 100)}%` : '0%',
        color: '#F59E0B',
      },
      {
        label: 'Subscriptions',
        amount: formatMinorCurrency(totals['Subscriptions'] || 0, primaryCurrency),
        percent: totalMinor > 0 ? `${Math.round(((totals['Subscriptions'] || 0) / totalMinor) * 100)}%` : '0%',
        color: '#E96140',
      },
    ];
  }, [items, primaryCurrency]);

  return (
    <ItemContext.Provider
      value={{
        db,
        items,
        occurrences,
        payments,
        dueSoonItems,
        everythingElseItems,
        loading,
        error,
        refreshItems,
        addItem,
        updateItem,
        deleteItem,
        markPaid,
        recordRefund,
        seedDemoData,
        accountCurrency,
        accountRegion,
        setAccountCurrency,
        setAccountRegion,
        primaryCurrency,
        activeItemsCount: items.length,
        monthlyCommitmentsMinor,
        monthlyCommitmentsTotal,
        monthlyCommitmentsFormatted,
        monthlyCommitmentsFormattedCompact,
        monthlyCommitmentsByCurrency,
        upcoming30DaysMinor,
        upcoming30DaysTotal,
        upcoming30DaysFormatted,
        upcoming30DaysFormattedCompact,
        upcoming30DaysByCurrency,
        upcoming30DaysCount,
        upcoming30DaysOccurrences,
        unpaidOccurrences,
        upNextItem,
        thisWeekItems,
        categoryBreakdown,
        clearUserData,
      }}
    >
      {children}
    </ItemContext.Provider>
  );
}

export function useItems() {
  const ctx = useContext(ItemContext);
  if (!ctx) {
    throw new Error('useItems must be used within an ItemProvider');
  }
  return ctx;
}

export default ItemContext;
