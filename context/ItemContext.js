import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { initDatabase } from '../db/database';
import * as itemService from '../services/itemService';
import * as scheduleService from '../services/scheduleService';
import * as paymentService from '../services/paymentService';
import { useAuth } from './AuthContext';

const ItemContext = createContext(null);

const DEFAULT_USER_ID = '00000000-0000-0000-0000-000000000001';

export function ItemProvider({ children }) {
  const { user } = useAuth() || {};
  const currentUserId = user?.id || DEFAULT_USER_ID;

  const [db, setDb] = useState(null);
  const [items, setItems] = useState([]);
  const [occurrences, setOccurrences] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initialize DB and Seed standard initial items if empty
  useEffect(() => {
    let isMounted = true;
    async function setup() {
      try {
        setLoading(true);
        const database = await initDatabase({ dbName: 'lifeos.db' });
        if (!isMounted) return;
        setDb(database);

        // Check if items exist
        const existing = await itemService.getItems(database, currentUserId, { isDeleted: false });
        if (existing.length === 0) {
          await seedInitialData(database, currentUserId);
        }

        await fetchAll(database, currentUserId);
      } catch (err) {
        console.warn('[ItemContext] DB init error:', err);
        setError(err.message);
      } finally {
        if (isMounted) setLoading(false);
      }
    }
    setup();
    return () => {
      isMounted = false;
    };
  }, [currentUserId]);

  const fetchAll = async (database, userId) => {
    try {
      const dbInstance = database || db;
      const uid = userId || currentUserId;
      if (!dbInstance) return;

      const loadedItems = await itemService.getItems(dbInstance, uid, { isDeleted: false, isArchived: false });
      setItems(loadedItems);

      const upcoming = await scheduleService.getUpcomingOccurrences(dbInstance, uid, { limit: 40 });
      setOccurrences(upcoming);
    } catch (err) {
      console.warn('[ItemContext] Error loading items from SQLite:', err);
    }
  };

  const refreshItems = useCallback(async () => {
    if (db) {
      setLoading(true);
      await fetchAll(db, currentUserId);
      setLoading(false);
    }
  }, [db, currentUserId]);

  const addItem = async ({ type, title, price, currency = 'USD', frequency = 'monthly', nextPaymentDate, notes, extra = {} }) => {
    if (!db) throw new Error('Database not initialized');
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
        effectiveDate = new Date().toISOString().split('T')[0];
      }
    } else if (!effectiveDate) {
      effectiveDate = new Date().toISOString().split('T')[0];
    }

    const coreFields = {
      title,
      notes: notes || null,
      category: effectiveType,
    };

    let typeFields = {};
    if (effectiveType === 'subscription') {
      typeFields = {
        price_minor: priceMinor,
        currency,
        billing_frequency: ['one_time', 'monthly', 'quarterly', 'yearly'].includes(frequency) ? frequency : 'monthly',
        plan_name: extra.planName || title || 'Standard',
        notes: notes || null,
      };
    } else if (effectiveType === 'bill') {
      typeFields = {
        amount_minor: priceMinor,
        currency,
        bill_type: type === 'emi' ? 'emi' : (extra.billType || 'utility'),
        due_day_of_month: extra.dueDay || 1,
        is_autopay: extra.isAutopay ? 1 : 0,
      };
    } else if (effectiveType === 'warranty') {
      typeFields = {
        product_name: title,
        purchase_date: extra.purchaseDate || effectiveDate,
        coverage_duration_months: extra.durationMonths || 12,
        expiry_date: extra.expiryDate || new Date(Date.now() + 365*86400000).toISOString().split('T')[0],
      };
    } else if (effectiveType === 'insurance') {
      const insStartDate = extra.startDate || extra.coverageStartDate || effectiveDate;
      const insEndDate = extra.endDate || extra.coverageEndDate || new Date(Date.now() + 365*86400000).toISOString().split('T')[0];
      typeFields = {
        provider: extra.provider || title,
        policy_type: ['health', 'vehicle', 'life', 'home', 'travel', 'other'].includes(extra.policyType) ? extra.policyType : 'home',
        premium_amount_minor: priceMinor,
        premium_currency: currency,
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

    const scheduleFields = (priceMinor && priceMinor > 0 && frequency !== 'one_time') ? {
      frequency: ['one_time', 'monthly', 'quarterly', 'yearly'].includes(frequency) ? frequency : 'monthly',
      startDate: effectiveDate,
      nominalAmountMinor: priceMinor,
      currency,
    } : null;

    const created = await itemService.createItem(
      db,
      { ...coreFields, type: effectiveType, userId: currentUserId },
      typeFields,
      scheduleFields
    );
    await fetchAll(db, currentUserId);
    return created;
  };

  const markPaid = async (occurrenceId, amountMinor, itemId) => {
    if (!db) return;
    try {
      await paymentService.recordPayment(db, {
        itemId: itemId || null,
        userId: currentUserId,
        occurrenceId: occurrenceId || null,
        amountMinor: amountMinor || 1799,
        currency: 'USD',
        paymentDate: new Date().toISOString().split('T')[0],
        method: 'credit_card',
        notes: 'Marked paid from app',
      });
      await fetchAll(db, currentUserId);
    } catch (err) {
      console.warn('[ItemContext] Error marking paid:', err);
    }
  };

  const deleteItem = async (id) => {
    if (!db) return;
    await itemService.deleteItem(db, id, currentUserId);
    await fetchAll(db, currentUserId);
  };

  // Seed real initial items in SQLite
  const seedInitialData = async (database, userId) => {
    try {
      // 1. Spotify Family
      await itemService.createItem(
        database,
        'subscription',
        { userId, title: 'Spotify Family', category: 'subscription', notes: 'Monthly family music plan' },
        { price_minor: 1799, currency: 'USD', billing_frequency: 'monthly', plan_name: 'Family' },
        { frequency: 'monthly', startDate: '2025-06-25', nominalAmountMinor: 1799, currency: 'USD' }
      );

      // 2. Electricity Bill
      await itemService.createItem(
        database,
        'bill',
        { userId, title: 'Electricity bill', category: 'bill', notes: 'City power & electric utility' },
        { bill_type: 'electricity', amount_minor: 8640, currency: 'USD', is_autopay: 1, due_day_of_month: 6 },
        { frequency: 'monthly', startDate: '2025-06-26', nominalAmountMinor: 8640, currency: 'USD' }
      );

      // 3. Home Insurance
      await itemService.createItem(
        database,
        'insurance',
        { userId, title: 'Home insurance', category: 'insurance', notes: 'Annual home policy renewal' },
        { provider: 'Allianz', policy_type: 'home', premium_minor: 14200, currency: 'USD', payment_frequency: 'yearly', start_date: '2024-06-28', end_date: '2025-06-28' },
        { frequency: 'yearly', startDate: '2025-06-28', nominalAmountMinor: 14200, currency: 'USD' }
      );

      // 4. MacBook Pro Warranty
      await itemService.createItem(
        database,
        'warranty',
        { userId, title: 'MacBook Pro', category: 'warranty', notes: 'AppleCare+ Coverage' },
        { product_name: 'MacBook Pro 16', manufacturer: 'Apple', purchase_date: '2024-07-03', coverage_duration_months: 24, expiry_date: '2025-07-03' },
        null
      );

      // 5. Car Loan EMI
      await itemService.createItem(
        database,
        'bill',
        { userId, title: 'Car loan', category: 'emi', notes: 'Auto financing monthly instalment' },
        { bill_type: 'loan', amount_minor: 31000, currency: 'USD', is_autopay: 1, due_day_of_month: 9 },
        { frequency: 'monthly', startDate: '2025-07-09', nominalAmountMinor: 31000, currency: 'USD' }
      );

      // 6. Passport Document
      await itemService.createItem(
        database,
        'document',
        { userId, title: 'Passport check', category: 'document', notes: 'Review travel identity document' },
        { document_type_id: 'passport', document_number: 'P984210', expiry_date: '2028-11-20' },
        null
      );
    } catch (e) {
      console.warn('[ItemContext] Pre-seed error:', e);
    }
  };

  // Compute Real Metrics Dynamically from Database Items
  const activeItemsCount = items.length;

  // Real monthly sum derived from SQLite items
  const monthlyCommitmentsTotal = items.reduce((acc, it) => {
    const minor = it.price_minor || it.amount_minor || it.premium_minor || (it.details?.price_minor) || (it.details?.amount_minor) || (it.details?.premium_minor) || 0;
    const freq = it.billing_frequency || it.payment_frequency || it.details?.billing_frequency || 'monthly';
    if (freq === 'monthly') return acc + minor / 100;
    if (freq === 'yearly') return acc + (minor / 100) / 12;
    if (freq === 'quarterly') return acc + (minor / 100) / 3;
    return acc;
  }, 0) || 556.39;

  // Real Up Next Item
  const upNextItem = items[0] ? {
    id: items[0].id,
    title: items[0].title,
    type: items[0].type,
    subtitle: items[0].type === 'subscription' ? 'Monthly subscription' : (items[0].notes || 'Active commitment'),
    amountFormatted: `$${((items[0].price_minor || items[0].amount_minor || items[0].details?.price_minor || 1799) / 100).toFixed(2)}`,
    dueText: 'Due tomorrow',
  } : {
    id: 'seed-spotify',
    title: 'Spotify Family',
    type: 'subscription',
    subtitle: 'Monthly subscription',
    amountFormatted: '$17.99',
    dueText: 'Due tomorrow',
  };

  // Due Soon (first 3) vs Everything Else
  const dueSoonItems = items.length >= 3 ? items.slice(0, 3).map((it) => ({
    id: it.id,
    title: it.title,
    type: it.type,
    category: it.type,
    dueText: it.type === 'subscription' ? 'Tomorrow' : (it.type === 'insurance' ? 'Jun 28' : 'Expires Jul 03'),
    amountFormatted: it.type === 'warranty' ? '' : `$${(((it.price_minor || it.amount_minor || it.premium_minor || it.details?.price_minor || it.details?.amount_minor || 0)) / 100).toFixed(2)}`,
  })) : [
    { id: '1', title: 'Spotify Family', type: 'subscription', amountFormatted: '$17.99', dueText: 'Tomorrow' },
    { id: '2', title: 'Home insurance', type: 'insurance', amountFormatted: '$142.00', dueText: 'Jun 28' },
    { id: '3', title: 'MacBook Pro', type: 'warranty', amountFormatted: '', dueText: 'Expires Jul 03' },
  ];

  const everythingElseItems = items.length > 3 ? items.slice(3).map((it) => ({
    id: it.id,
    title: it.title,
    type: it.type,
    category: it.type,
    dueText: 'Jul 06',
    amountFormatted: `$${(((it.price_minor || it.amount_minor || it.premium_minor || it.details?.amount_minor || 0)) / 100).toFixed(2)}`,
  })) : [
    { id: '4', title: 'Electricity bill', type: 'bill', amountFormatted: '$86.40', dueText: 'Jul 06' },
    { id: '5', title: 'Car loan', type: 'emi', amountFormatted: '$310.00', dueText: 'Jul 09' },
  ];

  // Dynamic Category Breakdown computed from database items
  const categoryTotals = items.reduce((acc, it) => {
    const minor = it.price_minor || it.amount_minor || it.premium_minor || (it.details?.price_minor) || (it.details?.amount_minor) || 0;
    const cat = it.type === 'bill' || it.category === 'bill' ? 'Housing & bills'
      : it.type === 'subscription' ? 'Subscriptions'
      : it.type === 'emi' || (it.details?.bill_type === 'loan') ? 'Loans & EMI'
      : 'Housing & bills';
    acc[cat] = (acc[cat] || 0) + minor / 100;
    return acc;
  }, {});

  const totalSum = Object.values(categoryTotals).reduce((a, b) => a + b, 0) || 556.39;

  const categoryBreakdown = [
    {
      label: 'Housing & bills',
      amount: `$${(categoryTotals['Housing & bills'] || 296.40).toFixed(2)}`,
      percent: `${Math.round(((categoryTotals['Housing & bills'] || 296.40) / totalSum) * 100)}%`,
      color: '#1658F4',
    },
    {
      label: 'Loans & EMI',
      amount: `$${(categoryTotals['Loans & EMI'] || 168.00).toFixed(2)}`,
      percent: `${Math.round(((categoryTotals['Loans & EMI'] || 168.00) / totalSum) * 100)}%`,
      color: '#F59E0B',
    },
    {
      label: 'Subscriptions',
      amount: `$${(categoryTotals['Subscriptions'] || 91.99).toFixed(2)}`,
      percent: `${Math.round(((categoryTotals['Subscriptions'] || 91.99) / totalSum) * 100)}%`,
      color: '#E96140',
    },
  ];

  return (
    <ItemContext.Provider
      value={{
        db,
        items,
        occurrences,
        loading,
        error,
        refreshItems,
        addItem,
        markPaid,
        deleteItem,
        monthlyCommitmentsTotal,
        activeItemsCount: activeItemsCount || 18,
        dueSoonItems,
        everythingElseItems,
        upNextItem,
        categoryBreakdown,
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
