// LifeOS Unified Life Item Engine — Recurrence & Schedule Service
// Coordinates schedule lifecycle and deterministic occurrence generation.

import { generateUUID, isValidCivilDate } from '../models/schemas.js';
import {
  todayCivil,
  parseCivilDate,
  addDays,
  getRollingLookaheadWindow,
  generateOccurrencesInRange,
  calculateNextOccurrenceDate,
} from '../utils/scheduleCalculator.js';
import { withSerializedTransaction, withConnection } from '../db/transactionManager.js';
import * as itemRepo from '../db/itemRepository.js';

/**
 * Creates a new recurrence schedule for a life item.
 * If replaceExisting is true, deactivates any existing active schedule for the item first.
 */
export async function createSchedule(db, scheduleData, { replaceExisting = true } = {}) {
  const {
    id = generateUUID(),
    itemId,
    item_id = itemId,
    userId,
    user_id = userId,
    frequency,
    intervalCount = 1,
    interval_count = intervalCount,
    anchorDay,
    anchor_day = anchorDay,
    startDate,
    start_date = startDate,
    endDate = null,
    end_date = endDate,
    nextDueDate,
    next_due_date = nextDueDate,
    timezone = 'UTC',
    isActive = 1,
    is_active = isActive,
  } = scheduleData;

  if (!item_id || !user_id || !frequency || !start_date) {
    throw new Error('[ScheduleService] Missing required fields: item_id, user_id, frequency, start_date.');
  }

  if (!isValidCivilDate(start_date)) {
    throw new Error(`[ScheduleService] start_date "${start_date}" is not a valid civil date.`);
  }

  if (end_date && !isValidCivilDate(end_date)) {
    throw new Error(`[ScheduleService] end_date "${end_date}" is not a valid civil date.`);
  }

  const effectiveAnchorDay = anchor_day || parseCivilDate(start_date).day;
  const effectiveNextDue = next_due_date || start_date;

  return await withSerializedTransaction(db, async () => {
    if (replaceExisting && is_active) {
      await db.runAsync(
        `UPDATE schedules
         SET is_active = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE item_id = ? AND user_id = ? AND is_active = 1;`,
        [item_id, user_id]
      );
    }

    await db.runAsync(
      `INSERT INTO schedules (id, item_id, user_id, frequency, interval_count, anchor_day, next_due_date, start_date, end_date, timezone, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);`,
      [
        id,
        item_id,
        user_id,
        frequency,
        Math.max(1, interval_count || 1),
        effectiveAnchorDay,
        effectiveNextDue,
        start_date,
        end_date,
        timezone,
        is_active ? 1 : 0,
      ]
    );

    return id;
  });
}

/**
 * Retrieves the active schedule for a life item.
 */
export async function getActiveSchedule(db, itemId, userId) {
  return await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT * FROM schedules WHERE item_id = ? AND user_id = ? AND is_active = 1;`,
      [itemId, userId]
    );
  });
}

/**
 * Retrieves a schedule by its unique ID.
 */
export async function getScheduleById(db, scheduleId, userId) {
  return await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT * FROM schedules WHERE id = ? AND user_id = ?;`,
      [scheduleId, userId]
    );
  });
}

/**
 * Pauses an active schedule.
 */
export async function pauseSchedule(db, scheduleId, userId) {
  return await withConnection(async () => {
    await db.runAsync(
      `UPDATE schedules
       SET is_active = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND user_id = ?;`,
      [scheduleId, userId]
    );
  });
}

/**
 * Resumes a schedule, deactivating any competing active schedule for the same item.
 */
export async function resumeSchedule(db, scheduleId, userId) {
  return await withSerializedTransaction(db, async () => {
    const target = await db.getFirstAsync(
      `SELECT item_id FROM schedules WHERE id = ? AND user_id = ?;`,
      [scheduleId, userId]
    );
    if (!target) {
      throw new Error(`[ScheduleService] Schedule not found: ${scheduleId}`);
    }

    // Deactivate others for same item
    await db.runAsync(
      `UPDATE schedules
       SET is_active = 0, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE item_id = ? AND user_id = ? AND id != ?;`,
      [target.item_id, userId, scheduleId]
    );

    await db.runAsync(
      `UPDATE schedules
       SET is_active = 1, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND user_id = ?;`,
      [scheduleId, userId]
    );
  });
}

/**
 * Cancels a schedule.
 */
export async function cancelSchedule(db, scheduleId, userId) {
  return await pauseSchedule(db, scheduleId, userId);
}

/**
 * Updates schedule parameters (frequency, intervalCount, anchorDay, endDate).
 */
export async function updateSchedule(db, scheduleId, userId, updates = {}) {
  return await withConnection(async () => {
    const clauses = [];
    const params = [];

    if (updates.frequency) {
      clauses.push(`frequency = ?`);
      params.push(updates.frequency);
    }
    if (updates.interval_count ?? updates.intervalCount) {
      clauses.push(`interval_count = ?`);
      params.push(updates.interval_count ?? updates.intervalCount);
    }
    if (updates.anchor_day ?? updates.anchorDay) {
      clauses.push(`anchor_day = ?`);
      params.push(updates.anchor_day ?? updates.anchorDay);
    }
    if (updates.end_date !== undefined || updates.endDate !== undefined) {
      clauses.push(`end_date = ?`);
      params.push(updates.end_date ?? updates.endDate ?? null);
    }
    if (updates.next_due_date ?? updates.nextDueDate) {
      clauses.push(`next_due_date = ?`);
      params.push(updates.next_due_date ?? updates.nextDueDate);
    }

    if (clauses.length === 0) return;

    clauses.push(`updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`);
    params.push(scheduleId, userId);

    await db.runAsync(
      `UPDATE schedules SET ${clauses.join(', ')} WHERE id = ? AND user_id = ?;`,
      params
    );
  });
}

/**
 * Idempotently generates occurrences for an active schedule within a lookahead window.
 * Skips existing occurrences (guaranteed by uq_occurrences_item_due).
 *
 * @param {Object} db
 * @param {string} scheduleId
 * @param {string} userId
 * @param {Object} [options]
 * @param {number} [options.lookaheadDays=90]
 * @param {string} [options.referenceDate=todayCivil()]
 * @returns {Promise<Array<Object>>} Array of newly created occurrences
 */
export async function generateOccurrences(
  db,
  scheduleId,
  userId,
  { lookaheadDays = 90, referenceDate = todayCivil() } = {}
) {
  return await withSerializedTransaction(db, async () => {
    const schedule = await db.getFirstAsync(
      `SELECT * FROM schedules WHERE id = ? AND user_id = ?;`,
      [scheduleId, userId]
    );

    if (!schedule || schedule.is_active === 0) {
      return [];
    }

    // Determine nominal amount and currency from item
    const item = await db.getFirstAsync(
      `SELECT id, type, is_deleted FROM life_items WHERE id = ? AND user_id = ?;`,
      [schedule.item_id, userId]
    );

    if (!item || item.is_deleted === 1) {
      return [];
    }

    let nominalAmountMinor = null;
    let currency = 'INR';

    let details = null;
    switch (item.type) {
      case 'subscription':
        details = await db.getFirstAsync(`SELECT price_minor, currency FROM item_subscriptions WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
        if (!details) {
          details = await db.getFirstAsync(`SELECT amount_minor, currency FROM item_bills WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
        }
        if (details) {
          nominalAmountMinor = details.price_minor ?? details.amount_minor ?? 0;
          currency = details.currency || 'INR';
        }
        break;
      case 'warranty':
        details = await db.getFirstAsync(`SELECT purchase_price_minor, currency FROM item_warranties WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
        if (details) {
          nominalAmountMinor = details.purchase_price_minor;
          currency = details.currency || 'INR';
        }
        break;
      case 'bill':
      case 'emi':
      case 'loan':
        details = await db.getFirstAsync(`SELECT amount_minor, currency FROM item_bills WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
        if (!details) {
          details = await db.getFirstAsync(`SELECT price_minor, currency FROM item_subscriptions WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
        }
        if (details) {
          nominalAmountMinor = details.amount_minor ?? details.price_minor ?? 0;
          currency = details.currency || 'INR';
        }
        break;
      case 'insurance':
        details = await db.getFirstAsync(`SELECT premium_amount_minor, premium_currency FROM item_insurances WHERE item_id = ? AND user_id = ?;`, [item.id, userId]);
        if (details) {
          nominalAmountMinor = details.premium_amount_minor;
          currency = details.premium_currency || 'INR';
        }
        break;
      default:
        break;
    }

    // Determine generation window (allow window to include schedule start_date if earlier than reference)
    const window = getRollingLookaheadWindow(referenceDate, lookaheadDays);
    const windowStart = schedule.start_date < window.startDate ? schedule.start_date : window.startDate;
    const windowEnd = window.endDate;

    const plannedOccurrences = generateOccurrencesInRange(
      schedule,
      windowStart,
      windowEnd,
      nominalAmountMinor,
      currency
    );

    const newlyCreated = [];

    for (const planned of plannedOccurrences) {
      // Check if an occurrence already exists for (item_id, due_date)
      const existing = await db.getFirstAsync(
        `SELECT id FROM occurrences WHERE item_id = ? AND due_date = ? AND is_deleted = 0;`,
        [schedule.item_id, planned.dueDate]
      );

      if (!existing) {
        const occId = generateUUID();
        await db.runAsync(
          `INSERT INTO occurrences (id, item_id, user_id, schedule_id, due_date, nominal_amount_minor, currency, lifecycle_status)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'open');`,
          [
            occId,
            schedule.item_id,
            schedule.user_id,
            schedule.id,
            planned.dueDate,
            planned.nominalAmountMinor,
            planned.currency,
          ]
        );

        newlyCreated.push({
          id: occId,
          itemId: schedule.item_id,
          userId: schedule.user_id,
          scheduleId: schedule.id,
          dueDate: planned.dueDate,
          nominalAmountMinor: planned.nominalAmountMinor,
          currency: planned.currency,
          lifecycleStatus: 'open',
        });
      }
    }

    // Update schedule's next_due_date to next open occurrence on or after referenceDate
    const nextOpen = await db.getFirstAsync(
      `SELECT due_date FROM occurrences
       WHERE item_id = ? AND user_id = ? AND due_date >= ? AND lifecycle_status = 'open' AND is_deleted = 0
       ORDER BY due_date ASC LIMIT 1;`,
      [schedule.item_id, userId, referenceDate]
    );

    if (nextOpen?.due_date) {
      await db.runAsync(
        `UPDATE schedules SET next_due_date = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?;`,
        [nextOpen.due_date, schedule.id]
      );
    }

    return newlyCreated;
  });
}

/**
 * Refreshes occurrences for a schedule over the rolling 90-day window.
 */
export async function refreshSchedule(db, scheduleId, userId) {
  return await generateOccurrences(db, scheduleId, userId, { lookaheadDays: 90 });
}

/**
 * Returns upcoming occurrences for a user or item.
 */
export async function getUpcomingOccurrences(db, userId, { itemId, limit = 20, fromDate = todayCivil() } = {}) {
  return await itemRepo.getOccurrences(db, userId, {
    itemId,
    startDate: fromDate,
    lifecycleStatus: 'open',
    limit,
  });
}

/**
 * Returns occurrences in a specified date range.
 */
export async function getOccurrencesInRange(db, userId, startDate, endDate, { itemId, limit = 100 } = {}) {
  return await itemRepo.getOccurrences(db, userId, {
    itemId,
    startDate,
    endDate,
    limit,
  });
}
