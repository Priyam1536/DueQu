// LifeOS Unified Life Item Engine — Database Repository Foundation
// Implements core CRUD, relational extension handling, scheduling, ledger, and account linking.
import { withSerializedTransaction, withConnection } from './transactionManager.js';

/**
 * Creates a Life Item and its type-specific relational extension record atomically.
 */
export async function createLifeItem(db, item, details = {}) {
  const {
    id,
    user_id,
    type,
    title,
    category = null,
    notes = null,
    lifecycle_status = 'active',
    is_pinned = 0,
    is_archived = 0,
    brand_name = null,
    brand_domain = null,
    brand_logo_url = null,
    brand_source = null,
  } = item;

  if (!id || !user_id || !type || !title) {
    throw new Error('[Repository Error] Missing required item fields: id, user_id, type, title.');
  }

  const validTypes = ['subscription', 'warranty', 'bill', 'insurance', 'document'];
  if (!validTypes.includes(type)) {
    throw new Error(`[Repository Error] Invalid life item type: ${type}`);
  }

  return await withSerializedTransaction(db, async () => {
    // 1. Insert core life_item
    await db.runAsync(
      `INSERT INTO life_items (id, user_id, type, title, category, notes, lifecycle_status, is_pinned, is_archived, brand_name, brand_domain, brand_logo_url, brand_source)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        user_id,
        type,
        title,
        category,
        notes,
        lifecycle_status,
        is_pinned ? 1 : 0,
        is_archived ? 1 : 0,
        brand_name,
        brand_domain,
        brand_logo_url,
        brand_source,
      ]
    );

    // 2. Insert type-specific extension table
    switch (type) {
      case 'subscription':
        await db.runAsync(
          `INSERT INTO item_subscriptions (item_id, user_id, provider, plan_name, price_minor, currency, billing_frequency, trial_end_date, auto_renew, cancellation_url, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            id,
            user_id,
            details.provider || null,
            details.plan_name || null,
            details.price_minor ?? null,
            details.currency || 'INR',
            details.billing_frequency || 'monthly',
            details.trial_end_date || null,
            details.auto_renew !== undefined ? (details.auto_renew ? 1 : 0) : 1,
            details.cancellation_url || null,
            details.notes || null,
          ]
        );
        break;

      case 'warranty':
        await db.runAsync(
          `INSERT INTO item_warranties (item_id, user_id, product_name, manufacturer, retailer, purchase_date, purchase_price_minor, currency, coverage_duration_months, expiry_date, invoice_reference, serial_number, notes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            id,
            user_id,
            details.product_name || null,
            details.manufacturer || null,
            details.retailer || null,
            details.purchase_date,
            details.purchase_price_minor ?? null,
            details.currency || 'INR',
            details.coverage_duration_months,
            details.expiry_date,
            details.invoice_reference || null,
            details.serial_number || null,
            details.notes || null,
          ]
        );
        break;

      case 'bill':
        await db.runAsync(
          `INSERT INTO item_bills (item_id, user_id, biller_name, bill_type, amount_minor, currency, is_variable_amount, is_autopay, payment_method_info, late_fee_minor, account_number_masked)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            id,
            user_id,
            details.biller_name || null,
            details.bill_type || 'utility',
            details.amount_minor ?? null,
            details.currency || 'INR',
            details.is_variable_amount ? 1 : 0,
            details.is_autopay ? 1 : 0,
            details.payment_method_info || null,
            details.late_fee_minor ?? null,
            details.account_number_masked || null,
          ]
        );
        break;

      case 'insurance':
        await db.runAsync(
          `INSERT INTO item_insurances (item_id, user_id, provider, policy_number, policy_type, premium_amount_minor, premium_currency, coverage_amount_minor, coverage_currency, coverage_start_date, coverage_end_date, policy_document_ref)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            id,
            user_id,
            details.provider,
            details.policy_number || null,
            details.policy_type || 'other',
            details.premium_amount_minor ?? null,
            details.premium_currency || 'INR',
            details.coverage_amount_minor ?? null,
            details.coverage_currency || 'INR',
            details.coverage_start_date,
            details.coverage_end_date,
            details.policy_document_ref || null,
          ]
        );
        break;

      case 'document':
        await db.runAsync(
          `INSERT INTO item_documents (item_id, user_id, document_type, issuer, document_number_masked, issue_date, expiry_date, storage_path, encryption_envelope_json, metadata_json)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
          [
            id,
            user_id,
            details.document_type || 'other',
            details.issuer || null,
            details.document_number_masked || null,
            details.issue_date || null,
            details.expiry_date || null,
            details.storage_path || null,
            details.encryption_envelope_json ? JSON.stringify(details.encryption_envelope_json) : null,
            details.metadata_json ? JSON.stringify(details.metadata_json) : null,
          ]
        );
        break;
    }
    return id;
  });
}

/**
 * Retrieves a Life Item by ID and userId, joining its type-specific details.
 */
export async function getLifeItemById(db, id, userId) {
  return await withConnection(async () => {
    const item = await db.getFirstAsync(
      `SELECT * FROM life_items WHERE id = ? AND user_id = ? AND is_deleted = 0;`,
      [id, userId]
    );
    if (!item) return null;

    let details = null;
    switch (item.type) {
      case 'subscription':
        details = await db.getFirstAsync(`SELECT * FROM item_subscriptions WHERE item_id = ? AND user_id = ?;`, [id, userId]);
        break;
      case 'warranty':
        details = await db.getFirstAsync(`SELECT * FROM item_warranties WHERE item_id = ? AND user_id = ?;`, [id, userId]);
        break;
      case 'bill':
        details = await db.getFirstAsync(`SELECT * FROM item_bills WHERE item_id = ? AND user_id = ?;`, [id, userId]);
        break;
      case 'insurance':
        details = await db.getFirstAsync(`SELECT * FROM item_insurances WHERE item_id = ? AND user_id = ?;`, [id, userId]);
        break;
      case 'document':
        details = await db.getFirstAsync(`SELECT * FROM item_documents WHERE item_id = ? AND user_id = ?;`, [id, userId]);
        break;
    }

    return { ...item, details: details || {} };
  });
}

/**
 * Queries Life Items for a user with optional filtering by type, status, or archive state.
 */
export async function getLifeItems(db, userId, filters = {}) {
  return await withConnection(async () => {
    const { type, lifecycle_status, is_archived = 0, is_pinned, includeDeleted = false, limit = 50, offset = 0 } = filters;

    let query = `SELECT * FROM life_items WHERE user_id = ?`;
    const params = [userId];

    if (!includeDeleted) {
      query += ` AND is_deleted = 0`;
    }
    if (is_archived !== undefined) {
      query += ` AND is_archived = ?`;
      params.push(is_archived ? 1 : 0);
    }
    if (type) {
      query += ` AND type = ?`;
      params.push(type);
    }
    if (lifecycle_status) {
      query += ` AND lifecycle_status = ?`;
      params.push(lifecycle_status);
    }
    if (is_pinned !== undefined) {
      query += ` AND is_pinned = ?`;
      params.push(is_pinned ? 1 : 0);
    }

    query += ` ORDER BY is_pinned DESC, updated_at DESC LIMIT ? OFFSET ?;`;
    params.push(limit, offset);

    const items = await db.getAllAsync(query, params);

    // Batch load type extension details for returned items
    const results = [];
    for (const item of items) {
      let details = null;
      switch (item.type) {
        case 'subscription':
          details = await db.getFirstAsync(`SELECT * FROM item_subscriptions WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
          break;
        case 'warranty':
          details = await db.getFirstAsync(`SELECT * FROM item_warranties WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
          break;
        case 'bill':
          details = await db.getFirstAsync(`SELECT * FROM item_bills WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
          break;
        case 'insurance':
          details = await db.getFirstAsync(`SELECT * FROM item_insurances WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
          break;
        case 'document':
          details = await db.getFirstAsync(`SELECT * FROM item_documents WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
          break;
      }
      results.push({ ...item, details: details || {} });
    }

    return results;
  });
}

/**
 * Updates a Life Item and its extension table atomically.
 */
export async function updateLifeItem(db, id, userId, updates = {}, detailUpdates = {}) {
  return await withSerializedTransaction(db, async () => {
    const coreFields = [
      'title',
      'category',
      'notes',
      'lifecycle_status',
      'is_pinned',
      'is_archived',
      'brand_name',
      'brand_domain',
      'brand_logo_url',
      'brand_source',
    ];
    const setClauses = [];
    const params = [];

    for (const field of coreFields) {
      if (updates[field] !== undefined) {
        setClauses.push(`${field} = ?`);
        params.push(typeof updates[field] === 'boolean' ? (updates[field] ? 1 : 0) : updates[field]);
      }
    }

    if (setClauses.length > 0) {
      setClauses.push(`updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`);
      setClauses.push(`version = version + 1`);
      params.push(id, userId);
      await db.runAsync(
        `UPDATE life_items SET ${setClauses.join(', ')} WHERE id = ? AND user_id = ?;`,
        params
      );
    }

    // Detail updates
    const item = await db.getFirstAsync(`SELECT type FROM life_items WHERE id = ? AND user_id = ?;`, [id, userId]);
    if (!item) return;

    const detailKeys = Object.keys(detailUpdates);
    if (detailKeys.length > 0) {
      let targetTable = null;
      switch (item.type) {
        case 'subscription': targetTable = 'item_subscriptions'; break;
        case 'warranty': targetTable = 'item_warranties'; break;
        case 'bill': targetTable = 'item_bills'; break;
        case 'insurance': targetTable = 'item_insurances'; break;
        case 'document': targetTable = 'item_documents'; break;
      }

      if (targetTable) {
        const detailClauses = [];
        const detailParams = [];
        for (const [k, v] of Object.entries(detailUpdates)) {
          detailClauses.push(`${k} = ?`);
          detailParams.push(typeof v === 'boolean' ? (v ? 1 : 0) : (typeof v === 'object' && v !== null ? JSON.stringify(v) : v));
        }
        detailParams.push(id, userId);
        await db.runAsync(
          `UPDATE ${targetTable} SET ${detailClauses.join(', ')} WHERE item_id = ? AND user_id = ?;`,
          detailParams
        );
      }
    }
  });
}

/**
 * Soft-deletes a Life Item and marks its occurrences as soft-deleted.
 */
export async function softDeleteLifeItem(db, id, userId) {
  return await withSerializedTransaction(db, async () => {
    await db.runAsync(
      `UPDATE life_items
       SET is_deleted = 1, deleted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND user_id = ?;`,
      [id, userId]
    );

    await db.runAsync(
      `UPDATE occurrences
       SET is_deleted = 1, deleted_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE item_id = ? AND user_id = ?;`,
      [id, userId]
    );
  });
}

// -------------------------------------------------------------
// Recurrence Schedules
// -------------------------------------------------------------

/**
 * Creates a recurrence schedule for an item.
 * Partial unique index guarantees at most one active schedule per item.
 */
export async function createSchedule(db, schedule) {
  const {
    id,
    item_id,
    user_id,
    frequency,
    interval_count = 1,
    anchor_day,
    next_due_date,
    start_date,
    end_date = null,
    timezone = 'UTC',
    is_active = 1,
  } = schedule;

  return await withConnection(async () => {
    await db.runAsync(
      `INSERT INTO schedules (id, item_id, user_id, frequency, interval_count, anchor_day, next_due_date, start_date, end_date, timezone, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [id, item_id, user_id, frequency, interval_count, anchor_day, next_due_date, start_date, end_date, timezone, is_active ? 1 : 0]
    );
    return id;
  });
}

export async function getActiveSchedule(db, itemId, userId) {
  return await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT * FROM schedules WHERE item_id = ? AND user_id = ? AND is_active = 1;`,
      [itemId, userId]
    );
  });
}

export async function deactivateSchedule(db, scheduleId, userId) {
  return await withConnection(async () => {
    await db.runAsync(
      `UPDATE schedules
       SET is_active = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND user_id = ?;`,
      [scheduleId, userId]
    );
  });
}

export async function updateScheduleNextDue(db, scheduleId, userId, nextDueDate) {
  return await withConnection(async () => {
    await db.runAsync(
      `UPDATE schedules
       SET next_due_date = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND user_id = ?;`,
      [nextDueDate, scheduleId, userId]
    );
  });
}

// -------------------------------------------------------------
// Occurrences
// -------------------------------------------------------------

/**
 * Creates an occurrence. Triggers enforce schedule ownership consistency.
 * Partial unique index prevents duplicate occurrences for the same item and due date.
 */
export async function createOccurrence(db, occurrence) {
  const {
    id,
    item_id,
    user_id,
    schedule_id = null,
    due_date,
    nominal_amount_minor = null,
    currency = 'INR',
    lifecycle_status = 'open',
  } = occurrence;

  return await withConnection(async () => {
    await db.runAsync(
      `INSERT INTO occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, lifecycle_status)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?);`,
      [id, item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, lifecycle_status]
    );
    return id;
  });
}

/**
 * Returns occurrences joined with derived settlement view.
 */
export async function getOccurrences(db, userId, filters = {}) {
  return await withConnection(async () => {
    const { itemId, startDate, endDate, lifecycleStatus, settlementStatus, limit = 100, offset = 0 } = filters;

    let query = `
      SELECT
        s.*,
        i.title AS item_title,
        i.type AS item_type,
        i.category AS item_category
      FROM v_occurrence_settlement s
      JOIN life_items i ON s.item_id = i.id
      WHERE s.user_id = ? AND i.is_deleted = 0
    `;
    const params = [userId];

    if (itemId) {
      query += ` AND s.item_id = ?`;
      params.push(itemId);
    }
    if (startDate) {
      query += ` AND s.due_date >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND s.due_date <= ?`;
      params.push(endDate);
    }
    if (lifecycleStatus) {
      query += ` AND s.lifecycle_status = ?`;
      params.push(lifecycleStatus);
    }
    if (settlementStatus) {
      query += ` AND s.settlement_status = ?`;
      params.push(settlementStatus);
    }

    query += ` ORDER BY s.due_date ASC LIMIT ? OFFSET ?;`;
    params.push(limit, offset);

    return await db.getAllAsync(query, params);
  });
}

export async function getOccurrenceById(db, id, userId) {
  return await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT
        s.*,
        i.title AS item_title,
        i.type AS item_type
       FROM v_occurrence_settlement s
       JOIN life_items i ON s.item_id = i.id
       WHERE s.occurrence_id = ? AND s.user_id = ?;`,
      [id, userId]
    );
  });
}

export async function updateOccurrenceStatus(db, id, userId, lifecycleStatus, completedAt = null) {
  return await withConnection(async () => {
    const compDate = lifecycleStatus === 'completed' ? (completedAt || new Date().toISOString()) : null;
    await db.runAsync(
      `UPDATE occurrences
       SET lifecycle_status = ?, completed_at = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND user_id = ?;`,
      [lifecycleStatus, compDate, id, userId]
    );
  });
}

// -------------------------------------------------------------
// Payment & Refund Ledger
// -------------------------------------------------------------

/**
 * Records a payment transaction against an occurrence or item.
 */
export async function recordPayment(db, payment) {
  const {
    id,
    item_id,
    user_id,
    occurrence_id = null,
    amount_minor,
    currency,
    status = 'succeeded',
    paid_at = new Date().toISOString(),
    payment_method = null,
    reference_number = null,
    receipt_url = null,
    notes = null,
  } = payment;

  return await withConnection(async () => {
    await db.runAsync(
      `INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, paid_at, status, payment_method, reference_number, receipt_url, notes)
       VALUES (?, ?, ?, ?, 'payment', NULL, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [id, item_id, user_id, occurrence_id, amount_minor, currency, status === 'succeeded' ? paid_at : null, status, payment_method, reference_number, receipt_url, notes]
    );
    return id;
  });
}

/**
 * Records a refund transaction referencing an original payment.
 * Triggers atomically guarantee original payment validity, currency match, and cumulative limit.
 */
export async function recordRefund(db, refund) {
  const {
    id,
    item_id,
    user_id,
    occurrence_id = null,
    original_payment_id,
    amount_minor,
    currency,
    status = 'succeeded',
    paid_at = new Date().toISOString(),
    payment_method = null,
    reference_number = null,
    receipt_url = null,
    notes = null,
  } = refund;

  if (!original_payment_id) {
    throw new Error('[Ledger Error] original_payment_id is required to record a refund.');
  }

  return await withConnection(async () => {
    await db.runAsync(
      `INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, paid_at, status, payment_method, reference_number, receipt_url, notes)
       VALUES (?, ?, ?, ?, 'refund', ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [id, item_id, user_id, occurrence_id, original_payment_id, amount_minor, currency, status === 'succeeded' ? paid_at : null, status, payment_method, reference_number, receipt_url, notes]
    );
    return id;
  });
}

export async function getPaymentsForOccurrence(db, occurrenceId, userId) {
  return await withConnection(async () => {
    return await db.getAllAsync(
      `SELECT * FROM payments WHERE occurrence_id = ? AND user_id = ? AND is_deleted = 0 ORDER BY created_at ASC;`,
      [occurrenceId, userId]
    );
  });
}

export async function getOccurrenceSettlement(db, occurrenceId, userId) {
  return await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT * FROM v_occurrence_settlement WHERE occurrence_id = ? AND user_id = ?;`,
      [occurrenceId, userId]
    );
  });
}

// -------------------------------------------------------------
// Account Linking & Identity Migration
// -------------------------------------------------------------

/**
 * Migrates local guest ownership to authenticated user ID atomically.
 * Updates life_items (which cascades via ON UPDATE CASCADE to all children)
 * and updates sync_queue, verifying 0 foreign-key violations before committing.
 */
export async function linkGuestAccount(db, guestUserId, authenticatedUserId) {
  return await withSerializedTransaction(db, async () => {
    // 1. Root cascade update
    await db.runAsync(
      `UPDATE life_items SET user_id = ? WHERE user_id = ?;`,
      [authenticatedUserId, guestUserId]
    );

    // 2. Update standalone sync queue
    await db.runAsync(
      `UPDATE sync_queue SET user_id = ? WHERE user_id = ?;`,
      [authenticatedUserId, guestUserId]
    );

    // 3. Pre-commit foreign key check
    const violations = await db.getAllAsync(`PRAGMA foreign_key_check;`);
    if (violations && violations.length > 0) {
      throw new Error(`[Account Linking Error] Foreign key violation detected during linking: ${JSON.stringify(violations)}`);
    }
  });
}
