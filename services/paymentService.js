// LifeOS Unified Life Item Engine — Payment & Ledger Service
// Manages financial transactions, refunds, ledger immutability, and occurrence settlements.

import { generateUUID } from '../models/schemas.js';
import { isValidMinorAmount, MAX_SAFE_MINOR_AMOUNT } from '../utils/currencyRegistry.js';
import { withSerializedTransaction, withConnection } from '../db/transactionManager.js';

export const PAYMENT_STATUSES = ['pending', 'succeeded', 'failed', 'cancelled'];

/**
 * Records a payment against an occurrence or life item.
 * Evaluates occurrence settlement and transitions occurrence lifecycle if satisfied.
 */
export async function recordPayment(db, occurrenceId, userId, paymentData = {}) {
  const {
    id = generateUUID(),
    amountMinor,
    amount_minor = amountMinor,
    currency: rawCurrency,
    status = 'succeeded',
    paidAt = status === 'succeeded' ? new Date().toISOString() : null,
    paid_at = paidAt,
    paymentMethod = null,
    payment_method = paymentMethod,
    referenceNumber = null,
    reference_number = referenceNumber,
    receiptUrl = null,
    receipt_url = receiptUrl,
    notes = null,
    itemId: explicitItemId = null,
  } = paymentData;

  if (!userId) {
    throw new Error('[PaymentService] userId is required.');
  }

  if (!isValidMinorAmount(amount_minor)) {
    throw new Error(`[PaymentService] Invalid amount_minor: ${amount_minor}. Must be a positive integer <= ${MAX_SAFE_MINOR_AMOUNT}.`);
  }

  if (!PAYMENT_STATUSES.includes(status)) {
    throw new Error(`[PaymentService] Invalid payment status: ${status}. Must be one of: ${PAYMENT_STATUSES.join(', ')}.`);
  }

  return await withSerializedTransaction(db, async () => {
    let resolvedItemId = explicitItemId;
    let currency = rawCurrency ? rawCurrency.trim().toUpperCase() : null;

    if (occurrenceId) {
      const occ = await db.getFirstAsync(
        `SELECT item_id, user_id, currency, nominal_amount_minor, lifecycle_status
         FROM occurrences WHERE id = ? AND user_id = ? AND is_deleted = 0;`,
        [occurrenceId, userId]
      );
      if (!occ) {
        throw new Error(`[PaymentService] Occurrence not found or access denied: ${occurrenceId}`);
      }
      resolvedItemId = occ.item_id;
      if (!currency) {
        currency = occ.currency;
      } else if (currency !== occ.currency) {
        throw new Error(`[PaymentService] Currency mismatch: payment currency (${currency}) must match occurrence currency (${occ.currency}).`);
      }
    }

    if (!resolvedItemId) {
      throw new Error('[PaymentService] Either occurrenceId or itemId must be provided.');
    }

    if (!currency) {
      currency = 'INR';
    }

    const effectivePaidAt = status === 'succeeded' ? (paid_at || new Date().toISOString()) : null;

    // 1. Insert payment record
    await db.runAsync(
      `INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, paid_at, status, payment_method, reference_number, receipt_url, notes)
       VALUES (?, ?, ?, ?, 'payment', NULL, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        resolvedItemId,
        userId,
        occurrenceId || null,
        amount_minor,
        currency,
        effectivePaidAt,
        status,
        payment_method,
        reference_number,
        receipt_url,
        notes,
      ]
    );

    // 2. If succeeded and occurrence attached, update occurrence status if satisfied
    if (occurrenceId && status === 'succeeded') {
      const settlement = await db.getFirstAsync(
        `SELECT settlement_status, outstanding_balance_minor, lifecycle_status
         FROM v_occurrence_settlement WHERE occurrence_id = ? AND user_id = ?;`,
        [occurrenceId, userId]
      );

      if (settlement && (settlement.settlement_status === 'paid' || settlement.settlement_status === 'overpaid')) {
        await db.runAsync(
          `UPDATE occurrences
           SET lifecycle_status = 'completed', completed_at = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND user_id = ?;`,
          [effectivePaidAt, occurrenceId, userId]
        );
      }
    }

    return id;
  });
}

/**
 * Updates status of a pending payment.
 * Succeeded payments are immutable per ledger rules.
 */
export async function updatePaymentStatus(db, paymentId, userId, newStatus, { paidAt = null } = {}) {
  if (!PAYMENT_STATUSES.includes(newStatus)) {
    throw new Error(`[PaymentService] Invalid payment status: ${newStatus}`);
  }

  return await withSerializedTransaction(db, async () => {
    const payment = await db.getFirstAsync(
      `SELECT * FROM payments WHERE id = ? AND user_id = ?;`,
      [paymentId, userId]
    );

    if (!payment) {
      throw new Error(`[PaymentService] Payment not found: ${paymentId}`);
    }

    if (payment.status === 'succeeded') {
      throw new Error('[PaymentService] Succeeded financial transactions are immutable and cannot be updated.');
    }

    const effectivePaidAt = newStatus === 'succeeded' ? (paidAt || new Date().toISOString()) : null;

    await db.runAsync(
      `UPDATE payments
       SET status = ?, paid_at = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND user_id = ?;`,
      [newStatus, effectivePaidAt, paymentId, userId]
    );

    // If transitioned to succeeded, check occurrence settlement
    if (payment.occurrence_id && newStatus === 'succeeded') {
      const settlement = await db.getFirstAsync(
        `SELECT settlement_status, outstanding_balance_minor
         FROM v_occurrence_settlement WHERE occurrence_id = ? AND user_id = ?;`,
        [payment.occurrence_id, userId]
      );

      if (settlement && (settlement.settlement_status === 'paid' || settlement.settlement_status === 'overpaid')) {
        await db.runAsync(
          `UPDATE occurrences
           SET lifecycle_status = 'completed', completed_at = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND user_id = ?;`,
          [effectivePaidAt, payment.occurrence_id, userId]
        );
      }
    }
  });
}

/**
 * Records a refund referencing an original successful payment.
 * Validates remaining refundable limit, currency, and triggers ensure ledger integrity.
 */
export async function recordRefund(db, originalPaymentId, userId, refundData = {}) {
  const {
    id = generateUUID(),
    amountMinor,
    amount_minor = amountMinor,
    status = 'succeeded',
    paidAt = status === 'succeeded' ? new Date().toISOString() : null,
    paid_at = paidAt,
    paymentMethod = null,
    payment_method = paymentMethod,
    referenceNumber = null,
    reference_number = referenceNumber,
    receiptUrl = null,
    receipt_url = receiptUrl,
    notes = null,
  } = refundData;

  if (!originalPaymentId || !userId) {
    throw new Error('[PaymentService] originalPaymentId and userId are required to issue a refund.');
  }

  if (!isValidMinorAmount(amount_minor)) {
    throw new Error(`[PaymentService] Invalid refund amount_minor: ${amount_minor}. Must be a positive integer.`);
  }

  return await withSerializedTransaction(db, async () => {
    // 1. Fetch and validate original payment
    const original = await db.getFirstAsync(
      `SELECT * FROM payments WHERE id = ? AND user_id = ? AND is_deleted = 0;`,
      [originalPaymentId, userId]
    );

    if (!original) {
      throw new Error(`[PaymentService] Original payment not found: ${originalPaymentId}`);
    }

    if (original.transaction_type !== 'payment') {
      throw new Error('[PaymentService] Cannot refund a transaction that is not a payment.');
    }

    if (original.status !== 'succeeded') {
      throw new Error(`[PaymentService] Cannot refund payment with status "${original.status}". Payment must be succeeded.`);
    }

    // 2. Check cumulative refund limit
    const refundSumRow = await db.getFirstAsync(
      `SELECT COALESCE(SUM(amount_minor), 0) AS total_refunded
       FROM payments
       WHERE original_payment_id = ? AND transaction_type = 'refund' AND status = 'succeeded' AND is_deleted = 0;`,
      [originalPaymentId]
    );

    const alreadyRefunded = refundSumRow?.total_refunded || 0;
    const remainingLimit = original.amount_minor - alreadyRefunded;

    if (amount_minor > remainingLimit) {
      throw new Error(
        `[PaymentService] Refund amount (${amount_minor}) exceeds remaining refundable balance (${remainingLimit}) of original payment (${original.amount_minor}).`
      );
    }

    const effectivePaidAt = status === 'succeeded' ? (paid_at || new Date().toISOString()) : null;

    // 3. Insert refund record
    await db.runAsync(
      `INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, paid_at, status, payment_method, reference_number, receipt_url, notes)
       VALUES (?, ?, ?, ?, 'refund', ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        original.item_id,
        userId,
        original.occurrence_id,
        original.id,
        amount_minor,
        original.currency,
        effectivePaidAt,
        status,
        payment_method,
        reference_number,
        receipt_url,
        notes,
      ]
    );

    // 4. If occurrence exists and was completed, but now has outstanding balance, reopen it
    if (original.occurrence_id && status === 'succeeded') {
      const settlement = await db.getFirstAsync(
        `SELECT settlement_status, outstanding_balance_minor
         FROM v_occurrence_settlement WHERE occurrence_id = ? AND user_id = ?;`,
        [original.occurrence_id, userId]
      );

      if (settlement && settlement.settlement_status !== 'paid' && settlement.settlement_status !== 'overpaid') {
        await db.runAsync(
          `UPDATE occurrences
           SET lifecycle_status = 'open', completed_at = NULL, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND user_id = ?;`,
          [original.occurrence_id, userId]
        );
      }
    }

    return id;
  });
}

/**
 * Returns all payments and refunds for a specific life item.
 */
export async function getPayments(db, itemId, userId) {
  return await withConnection(async () => {
    return await db.getAllAsync(
      `SELECT * FROM payments WHERE item_id = ? AND user_id = ? AND is_deleted = 0 ORDER BY created_at ASC;`,
      [itemId, userId]
    );
  });
}

/**
 * Returns payment and refund history for a specific occurrence.
 */
export async function getPaymentHistory(db, occurrenceId, userId) {
  return await withConnection(async () => {
    return await db.getAllAsync(
      `SELECT * FROM payments WHERE occurrence_id = ? AND user_id = ? AND is_deleted = 0 ORDER BY created_at ASC;`,
      [occurrenceId, userId]
    );
  });
}

/**
 * Returns derived settlement status and outstanding balance for an occurrence.
 */
export async function getOccurrenceSettlement(db, occurrenceId, userId) {
  return await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT * FROM v_occurrence_settlement WHERE occurrence_id = ? AND user_id = ?;`,
      [occurrenceId, userId]
    );
  });
}

/**
 * Returns outstanding balance in minor units for an occurrence.
 */
export async function getOutstandingBalance(db, occurrenceId, userId) {
  const settlement = await getOccurrenceSettlement(db, occurrenceId, userId);
  return settlement ? settlement.outstanding_balance_minor : 0;
}

/**
 * Returns total succeeded paid amount for an item in minor units.
 */
export async function getTotalPaid(db, itemId, userId) {
  return await withConnection(async () => {
    const row = await db.getFirstAsync(
      `SELECT COALESCE(SUM(amount_minor), 0) AS total_paid
       FROM payments
       WHERE item_id = ? AND user_id = ? AND transaction_type = 'payment' AND status = 'succeeded' AND is_deleted = 0;`,
      [itemId, userId]
    );
    return row?.total_paid || 0;
  });
}

/**
 * Returns total succeeded refunded amount for an item in minor units.
 */
export async function getTotalRefunded(db, itemId, userId) {
  return await withConnection(async () => {
    const row = await db.getFirstAsync(
      `SELECT COALESCE(SUM(amount_minor), 0) AS total_refunded
       FROM payments
       WHERE item_id = ? AND user_id = ? AND transaction_type = 'refund' AND status = 'succeeded' AND is_deleted = 0;`,
      [itemId, userId]
    );
    return row?.total_refunded || 0;
  });
}

/**
 * Returns all payments and refunds for a specific user, optionally filtered by date range.
 * Includes joined life item details (title, type, category).
 */
export async function getUserPayments(db, userId, { limit = 200, offset = 0, startDate = null, endDate = null } = {}) {
  if (!userId) return [];
  return await withConnection(async () => {
    let query = `
      SELECT p.*,
             COALESCE(i.title, 'Historical Item') AS item_title,
             COALESCE(i.type, 'bill') AS item_type,
             COALESCE(i.category, 'bill') AS item_category
      FROM payments p
      LEFT JOIN life_items i ON p.item_id = i.id
      WHERE p.user_id = ? AND p.is_deleted = 0
    `;
    const params = [userId];

    if (startDate) {
      query += ` AND COALESCE(p.paid_at, p.created_at) >= ?`;
      params.push(startDate);
    }
    if (endDate) {
      query += ` AND COALESCE(p.paid_at, p.created_at) <= ?`;
      params.push(endDate);
    }

    query += ` ORDER BY COALESCE(p.paid_at, p.created_at) DESC LIMIT ? OFFSET ?;`;
    params.push(limit, offset);

    return await db.getAllAsync(query, params);
  });
}

