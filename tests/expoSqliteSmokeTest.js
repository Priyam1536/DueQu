// LifeOS Expo-SQLite Runtime Smoke Test
// Runs directly inside the Expo SDK 58 React Native runtime on device / emulator
import { initDatabase, closeDatabase } from '../db/database';
import * as itemRepo from '../db/itemRepository';

export async function runExpoSqliteSmokeTest() {
  console.log('===========================================================');
  console.log('[EXPO-SQLITE RUNTIME SMOKE TEST] Starting...');
  console.log('===========================================================');

  const testDbName = 'smoke_test_runtime.db';
  const logs = [];
  const recordLog = (msg) => {
    console.log(msg);
    logs.push(msg);
  };

  let db = null;
  try {
    // 1. Initialize Database & Run Migrations
    db = await initDatabase({ dbName: testDbName });
    recordLog('[PASS] 1. Database opened with WAL mode and foreign keys enabled.');

    // 2. Foreign-Key Verification
    const fkRow = await db.getFirstAsync('PRAGMA foreign_keys;');
    const fkVal = fkRow ? (fkRow.foreign_keys ?? Object.values(fkRow)[0]) : 0;
    if (fkVal !== 1) throw new Error('Foreign keys not active on runtime');
    recordLog('[PASS] 2. PRAGMA foreign_keys confirmed active (=1).');

    // 3. Create Item & Extension Table
    const uid = 'runtime-test-user';
    await itemRepo.createLifeItem(db, {
      id: 'sub-rt',
      user_id: uid,
      type: 'subscription',
      title: 'Disney+ Hotstar',
    }, {
      provider: 'Disney',
      plan_name: 'Super Annual',
      price_minor: 89900,
      currency: 'INR',
      billing_frequency: 'yearly',
    });
    recordLog('[PASS] 3. Life item and extension table created.');

    // 4. Verify Extension Type Mismatch Rejection
    let typeMismatchBlocked = false;
    try {
      await db.runAsync(
        `INSERT INTO item_warranties (item_id, user_id, purchase_date, coverage_duration_months, expiry_date)
         VALUES ('sub-rt', ?, '2025-01-01', 12, '2026-01-01');`,
        [uid]
      );
    } catch (e) {
      typeMismatchBlocked = e.message.includes('Type Error');
    }
    if (!typeMismatchBlocked) throw new Error('Extension type mismatch was not blocked');
    recordLog('[PASS] 4. Extension table type check verified (mismatched type rejected).');

    // 5. Create Schedule & Occurrence
    await itemRepo.createSchedule(db, {
      id: 'sch-rt',
      item_id: 'sub-rt',
      user_id: uid,
      frequency: 'yearly',
      interval_count: 1,
      anchor_day: 10,
      next_due_date: '2026-05-10',
      start_date: '2025-05-10',
      is_active: 1,
    });

    await itemRepo.createOccurrence(db, {
      id: 'occ-rt',
      item_id: 'sub-rt',
      user_id: uid,
      schedule_id: 'sch-rt',
      due_date: '2026-05-10',
      nominal_amount_minor: 89900,
      currency: 'INR',
    });
    recordLog('[PASS] 5. Recurrence schedule and occurrence created.');

    // 6. Record Payment & Verify Settlement
    await itemRepo.recordPayment(db, {
      id: 'pay-rt',
      item_id: 'sub-rt',
      user_id: uid,
      occurrence_id: 'occ-rt',
      amount_minor: 89900,
      currency: 'INR',
      status: 'succeeded',
    });

    const s = await itemRepo.getOccurrenceSettlement(db, 'occ-rt', uid);
    if (s.settlement_status !== 'paid' || s.outstanding_balance_minor !== 0) {
      throw new Error(`Expected paid settlement, got ${JSON.stringify(s)}`);
    }
    recordLog('[PASS] 6. Payment recorded and occurrence derived as paid (balance: 0).');

    // 7. Verify is_deleted immutability on settled payment
    let softDeleteBlocked = false;
    try {
      await db.runAsync(`UPDATE payments SET is_deleted = 1 WHERE id = 'pay-rt';`);
    } catch (e) {
      softDeleteBlocked = e.message.includes('Succeeded financial transactions are immutable');
    }
    if (!softDeleteBlocked) throw new Error('Settled payment soft delete was not blocked');
    recordLog('[PASS] 7. Immutability of settled payment verified (soft-delete blocked).');

    // 8. Record Refund
    await itemRepo.recordRefund(db, {
      id: 'ref-rt',
      item_id: 'sub-rt',
      user_id: uid,
      occurrence_id: 'occ-rt',
      original_payment_id: 'pay-rt',
      amount_minor: 20000,
      currency: 'INR',
      status: 'succeeded',
    });

    const sPostRefund = await itemRepo.getOccurrenceSettlement(db, 'occ-rt', uid);
    if (sPostRefund.settlement_status !== 'partially_paid' || sPostRefund.outstanding_balance_minor !== 20000) {
      throw new Error(`Expected partially_paid post-refund, got ${JSON.stringify(sPostRefund)}`);
    }
    recordLog('[PASS] 8. Partial refund recorded and settlement updated to partially_paid.');

    // 9. Close and Reopen Database (Persistence)
    await closeDatabase();
    const reopenedDb = await initDatabase({ dbName: testDbName });
    const persistedItem = await itemRepo.getLifeItemById(reopenedDb, 'sub-rt', uid);
    if (!persistedItem || persistedItem.title !== 'Disney+ Hotstar') {
      throw new Error('Data persistence check failed upon reopen');
    }
    recordLog('[PASS] 9. Database closed and reopened; persistence verified.');

    recordLog('===========================================================');
    recordLog('[EXPO-SQLITE RUNTIME SMOKE TEST] ALL 9 RUNTIME CHECKS PASSED!');
    recordLog('===========================================================');
    return { success: true, logs };
  } catch (error) {
    recordLog(`[EXPO-SQLITE RUNTIME SMOKE TEST] FAILED: ${error.message}`);
    return { success: false, error: error.message, logs };
  } finally {
    if (db) {
      try {
        await closeDatabase();
      } catch {}
    }
  }
}
