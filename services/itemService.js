// LifeOS Unified Life Item Engine — Master Life Item Service
// Orchestrates Life Item lifecycle, validations, relational details, schedules, and occurrence generation.

import { validateLifeItem, isValidCivilDate } from '../models/schemas.js';
import * as itemRepo from '../db/itemRepository.js';
import * as scheduleService from './scheduleService.js';
import * as paymentService from './paymentService.js';
import { todayCivil, parseCivilDate, addDays } from '../utils/scheduleCalculator.js';
import { withConnection } from '../db/transactionManager.js';

/**
 * Creates a Life Item, its extension details, and automatic recurrence schedule if applicable.
 *
 * @param {Object} db - Database instance
 * @param {Object} itemData - Core life_items fields { userId, type, title, category, notes, ... }
 * @param {Object} [detailData={}] - Extension table fields
 * @param {Object|null} [scheduleOptions=null] - Optional custom schedule configuration
 * @returns {Promise<Object>} The fully created item with details and schedule
 */
export async function createItem(db, itemData, detailData = {}, scheduleOptions = null) {
  // 1. Schema Validation & Normalization
  const validation = validateLifeItem(itemData, detailData);
  if (!validation.isValid) {
    throw new Error(`[ItemService] Validation Failed:\n- ${validation.errors.join('\n- ')}`);
  }

  const item = validation.normalizedItem;
  const details = validation.normalizedDetails;

  // 2. Persist Core Item & Relational Details
  await itemRepo.createLifeItem(db, item, details);

  // 3. Determine and Configure Recurrence Schedule
  let scheduleConfig = scheduleOptions;

  if (!scheduleConfig) {
    if (item.type === 'subscription') {
      const freq = details.billing_frequency || 'monthly';
      const startDate = details.trial_end_date && details.trial_end_date >= todayCivil()
        ? details.trial_end_date
        : todayCivil();
      const anchorDay = parseCivilDate(startDate).day;

      scheduleConfig = {
        frequency: freq,
        intervalCount: 1,
        anchorDay,
        startDate,
        nextDueDate: startDate,
      };
    } else if (item.type === 'bill') {
      const startDate = todayCivil();
      const anchorDay = parseCivilDate(startDate).day;

      scheduleConfig = {
        frequency: 'monthly',
        intervalCount: 1,
        anchorDay,
        startDate,
        nextDueDate: startDate,
      };
    } else if (item.type === 'warranty' && details.expiry_date) {
      scheduleConfig = {
        frequency: 'one_time',
        intervalCount: 1,
        anchorDay: parseCivilDate(details.expiry_date).day,
        startDate: details.expiry_date,
        nextDueDate: details.expiry_date,
      };
    } else if (item.type === 'insurance' && details.coverage_end_date) {
      scheduleConfig = {
        frequency: 'yearly',
        intervalCount: 1,
        anchorDay: parseCivilDate(details.coverage_end_date).day,
        startDate: details.coverage_end_date,
        nextDueDate: details.coverage_end_date,
      };
    } else if (item.type === 'document' && details.expiry_date) {
      scheduleConfig = {
        frequency: 'one_time',
        intervalCount: 1,
        anchorDay: parseCivilDate(details.expiry_date).day,
        startDate: details.expiry_date,
        nextDueDate: details.expiry_date,
      };
    }
  }

  // 4. Create Schedule & Generate Rolling Occurrences if applicable
  if (scheduleConfig) {
    const schId = await scheduleService.createSchedule(db, {
      itemId: item.id,
      userId: item.user_id,
      ...scheduleConfig,
    });

    await scheduleService.generateOccurrences(db, schId, item.user_id);
  }

  // 5. Return Full Item Representation
  return await getItemById(db, item.id, item.user_id);
}

/**
 * Retrieves a Life Item by ID and user ID, joined with its extension details,
 * active schedule, and financial summary.
 */
export async function getItemById(db, id, userId) {
  const item = await itemRepo.getLifeItemById(db, id, userId);
  if (!item) return null;

  const schedule = await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT * FROM schedules WHERE item_id = ? AND user_id = ? ORDER BY is_active DESC, updated_at DESC LIMIT 1;`,
      [id, userId]
    );
  });
  const totalPaid = await paymentService.getTotalPaid(db, id, userId);
  const totalRefunded = await paymentService.getTotalRefunded(db, id, userId);

  return {
    ...item,
    schedule: schedule || null,
    financialSummary: {
      totalPaidMinor: totalPaid,
      totalRefundedMinor: totalRefunded,
      netPaidMinor: totalPaid - totalRefunded,
    },
  };
}

/**
 * Queries Life Items with optional filtering.
 */
export async function getItems(db, userId, filters = {}) {
  return await itemRepo.getLifeItems(db, userId, filters);
}

/**
 * Updates an item and its details.
 */
export async function updateItem(db, id, userId, updates = {}, detailUpdates = {}) {
  await itemRepo.updateLifeItem(db, id, userId, updates, detailUpdates);

  // If updates include changes to billing_frequency or end_date, adjust schedule
  const activeSch = await scheduleService.getActiveSchedule(db, id, userId);
  if (activeSch) {
    const schUpdates = {};
    if (detailUpdates.billing_frequency ?? detailUpdates.billingFrequency) {
      schUpdates.frequency = detailUpdates.billing_frequency ?? detailUpdates.billingFrequency;
    }
    if (detailUpdates.expiry_date ?? detailUpdates.expiryDate) {
      schUpdates.end_date = detailUpdates.expiry_date ?? detailUpdates.expiryDate;
    }

    if (Object.keys(schUpdates).length > 0) {
      await scheduleService.updateSchedule(db, activeSch.id, userId, schUpdates);
      await scheduleService.refreshSchedule(db, activeSch.id, userId);
    }
  }

  return await getItemById(db, id, userId);
}

/**
 * Archives an item and pauses its schedule.
 */
export async function archiveItem(db, id, userId) {
  await itemRepo.updateLifeItem(db, id, userId, {
    is_archived: 1,
    lifecycle_status: 'archived',
  });

  const activeSch = await scheduleService.getActiveSchedule(db, id, userId);
  if (activeSch) {
    await scheduleService.pauseSchedule(db, activeSch.id, userId);
  }

  return await getItemById(db, id, userId);
}

/**
 * Unarchives an item.
 */
export async function unarchiveItem(db, id, userId) {
  await itemRepo.updateLifeItem(db, id, userId, {
    is_archived: 0,
    lifecycle_status: 'active',
  });

  const sch = await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT id FROM schedules WHERE item_id = ? AND user_id = ? ORDER BY updated_at DESC LIMIT 1;`,
      [id, userId]
    );
  });
  if (sch) {
    await scheduleService.resumeSchedule(db, sch.id, userId);
  }

  return await getItemById(db, id, userId);
}

/**
 * Pauses an active item.
 */
export async function pauseItem(db, id, userId) {
  await itemRepo.updateLifeItem(db, id, userId, {
    lifecycle_status: 'paused',
  });

  const activeSch = await scheduleService.getActiveSchedule(db, id, userId);
  if (activeSch) {
    await scheduleService.pauseSchedule(db, activeSch.id, userId);
  }

  return await getItemById(db, id, userId);
}

/**
 * Resumes a paused item and refreshes occurrences.
 */
export async function resumeItem(db, id, userId) {
  await itemRepo.updateLifeItem(db, id, userId, {
    lifecycle_status: 'active',
  });

  const sch = await withConnection(async () => {
    return await db.getFirstAsync(
      `SELECT id FROM schedules WHERE item_id = ? AND user_id = ? ORDER BY updated_at DESC LIMIT 1;`,
      [id, userId]
    );
  });
  if (sch) {
    await scheduleService.resumeSchedule(db, sch.id, userId);
    await scheduleService.refreshSchedule(db, sch.id, userId);
  }

  return await getItemById(db, id, userId);
}

/**
 * Cancels an item and its active schedule.
 */
export async function cancelItem(db, id, userId) {
  await itemRepo.updateLifeItem(db, id, userId, {
    lifecycle_status: 'cancelled',
  });

  const activeSch = await scheduleService.getActiveSchedule(db, id, userId);
  if (activeSch) {
    await scheduleService.cancelSchedule(db, activeSch.id, userId);
  }

  // Cancel future open occurrences
  await withConnection(async () => {
    await db.runAsync(
      `UPDATE occurrences
       SET lifecycle_status = 'cancelled', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE item_id = ? AND user_id = ? AND due_date >= ? AND lifecycle_status = 'open' AND is_deleted = 0;`,
      [id, userId, todayCivil()]
    );
  });

  return await getItemById(db, id, userId);
}

/**
 * Soft-deletes an item and marks occurrences deleted.
 */
export async function deleteItem(db, id, userId) {
  const activeSch = await scheduleService.getActiveSchedule(db, id, userId);
  if (activeSch) {
    await scheduleService.pauseSchedule(db, activeSch.id, userId);
  }

  await itemRepo.softDeleteLifeItem(db, id, userId);
  return true;
}

/**
 * Refreshes recurring occurrences for all active items belonging to a user.
 * Ensures the rolling 90-day window is maintained.
 */
export async function refreshItems(db, userId) {
  const activeSchedules = await withConnection(async () => {
    return await db.getAllAsync(
      `SELECT s.id, s.item_id
       FROM schedules s
       JOIN life_items i ON s.item_id = i.id
       WHERE s.user_id = ? AND s.is_active = 1 AND i.lifecycle_status = 'active' AND i.is_deleted = 0;`,
      [userId]
    );
  });

  let refreshedCount = 0;
  for (const sch of activeSchedules) {
    const newlyCreated = await scheduleService.refreshSchedule(db, sch.id, userId);
    refreshedCount += newlyCreated.length;
  }

  return { activeSchedulesCount: activeSchedules.length, newlyCreatedOccurrences: refreshedCount };
}
