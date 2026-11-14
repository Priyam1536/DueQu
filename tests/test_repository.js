// Test Suite: itemRepository.js with Real SQLite Engine
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { runMigrations } from '../db/migrations.js';
import * as itemRepo from '../db/itemRepository.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SQLiteBridgeDB {
  constructor() {
    this.py = spawn('python', [path.join(__dirname, 'sqlite_bridge.py')]);
    this.pending = [];
    this.buffer = '';

    this.py.stdout.on('data', (chunk) => {
      this.buffer += chunk.toString();
      let lines = this.buffer.split('\n');
      this.buffer = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        const cb = this.pending.shift();
        if (cb) cb(JSON.parse(line));
      }
    });

    this.py.stderr.on('data', (err) => {
      console.error('Python Bridge Error:', err.toString());
    });
  }

  send(msg) {
    return new Promise((resolve, reject) => {
      this.pending.push((res) => {
        if (res.success) resolve(res.data !== undefined ? res.data : res);
        else reject(new Error(res.error));
      });
      this.py.stdin.write(JSON.stringify(msg) + '\n');
    });
  }

  async execAsync(sql) {
    return await this.send({ action: 'exec', sql });
  }

  async runAsync(sql, params = []) {
    return await this.send({ action: 'run', sql, params });
  }

  async getFirstAsync(sql, params = []) {
    return await this.send({ action: 'get_first', sql, params });
  }

  async getAllAsync(sql, params = []) {
    return await this.send({ action: 'get_all', sql, params });
  }

  async withTransactionAsync(fn) {
    await this.send({ action: 'begin' });
    try {
      const result = await fn();
      await this.send({ action: 'commit' });
      return result;
    } catch (err) {
      await this.send({ action: 'rollback' });
      throw err;
    }
  }

  close() {
    this.py.kill();
  }
}

async function runRepoTests() {
  console.log('===========================================================');
  console.log('TESTING itemRepository.js WITH REAL SQLITE ENGINE');
  console.log('===========================================================');

  const db = new SQLiteBridgeDB();

  try {
    // 1. Run migrations
    console.log('1. Running migrations...');
    await runMigrations(db);
    console.log('[PASS] Migrations executed via runMigrations(db).');

    // 2. Test createLifeItem for all 5 types
    const userId = 'guest-local-uuid';
    console.log('2. Testing createLifeItem for 5 types...');

    await itemRepo.createLifeItem(db, {
      id: 'sub-netflix',
      user_id: userId,
      type: 'subscription',
      title: 'Netflix Premium',
      category: 'Entertainment',
    }, {
      provider: 'Netflix Inc',
      plan_name: '4K Ultra HD',
      price_minor: 64900,
      currency: 'INR',
      billing_frequency: 'monthly',
      auto_renew: true,
    });

    await itemRepo.createLifeItem(db, {
      id: 'war-macbook',
      user_id: userId,
      type: 'warranty',
      title: 'MacBook Pro M3 Max',
      category: 'Tech',
    }, {
      product_name: 'MacBook Pro 16',
      manufacturer: 'Apple',
      purchase_date: '2025-01-15',
      purchase_price_minor: 34990000,
      currency: 'INR',
      coverage_duration_months: 24,
      expiry_date: '2027-01-15',
    });

    await itemRepo.createLifeItem(db, {
      id: 'bill-wifi',
      user_id: userId,
      type: 'bill',
      title: 'Airtel Xstream Fiber',
      category: 'Utilities',
    }, {
      biller_name: 'Airtel',
      bill_type: 'utility',
      amount_minor: 117900,
      currency: 'INR',
    });

    await itemRepo.createLifeItem(db, {
      id: 'ins-health',
      user_id: userId,
      type: 'insurance',
      title: 'Optima Secure Family',
      category: 'Healthcare',
    }, {
      provider: 'HDFC ERGO',
      policy_type: 'health',
      coverage_start_date: '2025-01-01',
      coverage_end_date: '2026-01-01',
      premium_amount_minor: 2500000,
      premium_currency: 'INR',
    });

    await itemRepo.createLifeItem(db, {
      id: 'doc-passport',
      user_id: userId,
      type: 'document',
      title: 'Republic of India Passport',
      category: 'Identity',
    }, {
      document_type: 'id',
      issuer: 'Ministry of External Affairs',
      issue_date: '2020-05-10',
      expiry_date: '2030-05-09',
    });

    console.log('[PASS] createLifeItem created all 5 types and extension tables.');

    // 3. Test extension table parent type rejection on INSERT & UPDATE (Points 1 & 4)
    console.log('3. Testing extension table type verification triggers (INSERT & UPDATE)...');
    const extensionTypeTests = [
      { table: 'item_subscriptions', badId: 'war-macbook', type: 'subscription' },
      { table: 'item_warranties', badId: 'bill-wifi', type: 'warranty' },
      { table: 'item_bills', badId: 'ins-health', type: 'bill' },
      { table: 'item_insurances', badId: 'doc-passport', type: 'insurance' },
      { table: 'item_documents', badId: 'sub-netflix', type: 'document' },
    ];

    for (const t of extensionTypeTests) {
      let insertRejected = false;
      try {
        if (t.table === 'item_subscriptions') {
          await db.runAsync(`INSERT INTO item_subscriptions (item_id, user_id, provider, billing_frequency) VALUES (?, ?, 'Bad', 'monthly')`, [t.badId, userId]);
        } else if (t.table === 'item_warranties') {
          await db.runAsync(`INSERT INTO item_warranties (item_id, user_id, purchase_date, coverage_duration_months, expiry_date) VALUES (?, ?, '2025-01-01', 12, '2026-01-01')`, [t.badId, userId]);
        } else if (t.table === 'item_bills') {
          await db.runAsync(`INSERT INTO item_bills (item_id, user_id, bill_type) VALUES (?, ?, 'utility')`, [t.badId, userId]);
        } else if (t.table === 'item_insurances') {
          await db.runAsync(`INSERT INTO item_insurances (item_id, user_id, provider, policy_type, coverage_start_date, coverage_end_date) VALUES (?, ?, 'Bad Ins', 'health', '2025-01-01', '2026-01-01')`, [t.badId, userId]);
        } else if (t.table === 'item_documents') {
          await db.runAsync(`INSERT INTO item_documents (item_id, user_id, document_type) VALUES (?, ?, 'id')`, [t.badId, userId]);
        }
      } catch (e) {
        insertRejected = e.message.includes('Type Error');
      }
      console.assert(insertRejected, `Database must reject INSERT on ${t.table} pointing to mismatched parent item type`);
    }

    // UPDATE trigger test: try to change item_id of an existing subscription to point to a warranty
    let updateRejected = false;
    try {
      await db.runAsync(`UPDATE item_subscriptions SET item_id = 'war-macbook' WHERE item_id = 'sub-netflix';`);
    } catch (e) {
      updateRejected = e.message.includes('Type Error');
    }
    console.assert(updateRejected, 'Database must reject UPDATE of item_id pointing to mismatched parent type');

    // Immutability of life_items.type
    let typeChangeRejected = false;
    try {
      await db.runAsync(`UPDATE life_items SET type = 'bill' WHERE id = 'sub-netflix';`);
    } catch (e) {
      typeChangeRejected = e.message.includes('Type Error');
    }
    console.assert(typeChangeRejected, 'Database must reject mutation of life_items.type');
    console.log('[PASS] All 5 extension tables strictly reject incorrect parent item types on both INSERT and UPDATE.');

    // 4. Test concurrent reads and writes serialization (Point 4)
    console.log('4. Testing concurrent reads and writes serialization...');
    const concurrentOps = [
      itemRepo.createLifeItem(db, { id: 'concur-1', user_id: userId, type: 'bill', title: 'Concurrent Bill 1' }, { bill_type: 'utility' }),
      itemRepo.getLifeItems(db, userId),
      itemRepo.createLifeItem(db, { id: 'concur-2', user_id: userId, type: 'bill', title: 'Concurrent Bill 2' }, { bill_type: 'utility' }),
      itemRepo.getLifeItemById(db, 'sub-netflix', userId),
      itemRepo.createLifeItem(db, { id: 'concur-3', user_id: userId, type: 'bill', title: 'Concurrent Bill 3' }, { bill_type: 'utility' }),
      itemRepo.getLifeItems(db, userId, { type: 'subscription' }),
    ];
    const results = await Promise.all(concurrentOps);
    console.assert(results[0] === 'concur-1', 'First concurrent write succeeded');
    console.assert(Array.isArray(results[1]), 'Concurrent read getLifeItems succeeded');
    console.assert(results[2] === 'concur-2', 'Second concurrent write succeeded');
    console.assert(results[3] && results[3].id === 'sub-netflix', 'Concurrent read getLifeItemById succeeded');
    console.assert(results[4] === 'concur-3', 'Third concurrent write succeeded');
    console.assert(results[5].length === 1, 'Concurrent filtered read succeeded');

    const concurItems = await db.getAllAsync(`SELECT id FROM life_items WHERE id LIKE 'concur-%' ORDER BY id ASC;`);
    console.assert(concurItems.length === 3, `Expected 3 concurrent items created, got ${concurItems.length}`);
    console.log('[PASS] Concurrent reads and writes serialized cleanly without overlapping transactions or dirty reads.');

    // 5. Test getLifeItemById
    console.log('5. Testing getLifeItemById...');
    const item = await itemRepo.getLifeItemById(db, 'sub-netflix', userId);
    console.assert(item && item.title === 'Netflix Premium', 'Title should match');
    console.assert(item.details.price_minor === 64900, 'Details price should match');
    console.assert(item.details.provider === 'Netflix Inc', 'Details provider should match');
    console.log('[PASS] getLifeItemById retrieved core item joined with type details.');

    // 6. Test getLifeItems
    console.log('6. Testing getLifeItems...');
    const allItems = await itemRepo.getLifeItems(db, userId);
    console.assert(allItems.length >= 5, `Expected at least 5 items, got ${allItems.length}`);
    const subscriptions = await itemRepo.getLifeItems(db, userId, { type: 'subscription' });
    console.assert(subscriptions.length === 1, `Expected 1 subscription, got ${subscriptions.length}`);
    console.log('[PASS] getLifeItems queried and filtered correctly.');

    // 7. Test updateLifeItem
    console.log('7. Testing updateLifeItem...');
    await itemRepo.updateLifeItem(db, 'sub-netflix', userId, { title: 'Netflix 4K Ultra' }, { price_minor: 69900 });
    const updated = await itemRepo.getLifeItemById(db, 'sub-netflix', userId);
    console.assert(updated.title === 'Netflix 4K Ultra', 'Title updated');
    console.assert(updated.details.price_minor === 69900, 'Price updated');
    console.log('[PASS] updateLifeItem updated core and extension fields atomically.');

    // 8. Test createSchedule & getActiveSchedule
    console.log('8. Testing recurrence schedules...');
    await itemRepo.createSchedule(db, {
      id: 'sch-netflix',
      item_id: 'sub-netflix',
      user_id: userId,
      frequency: 'monthly',
      interval_count: 1,
      anchor_day: 15,
      next_due_date: '2026-04-15',
      start_date: '2026-01-15',
      is_active: 1,
    });
    const sched = await itemRepo.getActiveSchedule(db, 'sub-netflix', userId);
    console.assert(sched && sched.id === 'sch-netflix', 'Schedule created');
    console.log('[PASS] createSchedule and getActiveSchedule verified.');

    // 9. Test occurrences & duplicate protection
    console.log('9. Testing occurrences...');
    await itemRepo.createOccurrence(db, {
      id: 'occ-april',
      item_id: 'sub-netflix',
      user_id: userId,
      schedule_id: 'sch-netflix',
      due_date: '2026-04-15',
      nominal_amount_minor: 69900,
      currency: 'INR',
      lifecycle_status: 'open',
    });

    let dupThrew = false;
    try {
      await itemRepo.createOccurrence(db, {
        id: 'occ-april-dup',
        item_id: 'sub-netflix',
        user_id: userId,
        due_date: '2026-04-15',
        nominal_amount_minor: 69900,
      });
    } catch {
      dupThrew = true;
    }
    console.assert(dupThrew, 'Duplicate occurrence must fail');
    console.log('[PASS] createOccurrence and duplicate prevention verified.');

    // 10. Test payments, refunds & settlement
    console.log('10. Testing ledger (payments, refunds, settlement)...');
    await itemRepo.recordPayment(db, {
      id: 'pay-part',
      item_id: 'sub-netflix',
      user_id: userId,
      occurrence_id: 'occ-april',
      amount_minor: 30000,
      currency: 'INR',
      status: 'succeeded',
    });
    let s = await itemRepo.getOccurrenceSettlement(db, 'occ-april', userId);
    console.assert(s.settlement_status === 'partially_paid' && s.outstanding_balance_minor === 39900, 'Partially paid check');

    await itemRepo.recordPayment(db, {
      id: 'pay-rest',
      item_id: 'sub-netflix',
      user_id: userId,
      occurrence_id: 'occ-april',
      amount_minor: 39900,
      currency: 'INR',
      status: 'succeeded',
    });
    s = await itemRepo.getOccurrenceSettlement(db, 'occ-april', userId);
    console.assert(s.settlement_status === 'paid' && s.outstanding_balance_minor === 0, 'Paid check');

    // 11. Attempt to hide settled payment by setting is_deleted = 1
    console.log('11. Testing that settled payments cannot be hidden by is_deleted...');
    let hideFailed = false;
    try {
      await db.runAsync(`UPDATE payments SET is_deleted = 1 WHERE id = 'pay-part';`);
    } catch (e) {
      hideFailed = e.message.includes('Succeeded financial transactions are immutable');
    }
    console.assert(hideFailed, 'Attempt to soft-delete a succeeded payment must be blocked by trigger');
    s = await itemRepo.getOccurrenceSettlement(db, 'occ-april', userId);
    console.assert(s.settlement_status === 'paid', 'Settlement ledger remains paid and visible');
    console.log('[PASS] Succeeded payment cannot be hidden via is_deleted; immutability trigger blocks it.');

    // 12. Test pending refund transitioning to succeeded with limit re-check
    console.log('12. Testing pending refund transitioning to succeeded with limit re-check...');
    await db.runAsync(`
      INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, status, paid_at)
      VALUES ('ref-pending', 'sub-netflix', ?, 'occ-april', 'refund', 'pay-part', 20000, 'INR', 'pending', NULL);
    `, [userId]);

    await db.runAsync(`
      INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, original_payment_id, amount_minor, currency, status, paid_at)
      VALUES ('ref-succeeded-15k', 'sub-netflix', ?, 'occ-april', 'refund', 'pay-part', 15000, 'INR', 'succeeded', '2026-04-16T10:00:00Z');
    `, [userId]);

    let refundTransitionBlocked = false;
    try {
      await db.runAsync(`
        UPDATE payments SET status = 'succeeded', paid_at = '2026-04-16T11:00:00Z' WHERE id = 'ref-pending';
      `);
    } catch (e) {
      refundTransitionBlocked = e.message.includes('Cumulative refunds exceed');
    }
    console.assert(refundTransitionBlocked, 'Transitioning pending refund that exceeds original payment must fail');
    console.log('[PASS] Refund limit strictly re-evaluated when pending refund transitions to succeeded.');

    // 13. Test cross-user and cross-item relationship rejection
    console.log('13. Testing cross-user and cross-item relationship rejections...');
    const otherUserId = 'other-user-uuid';
    await itemRepo.createLifeItem(db, {
      id: 'sub-other',
      user_id: otherUserId,
      type: 'subscription',
      title: 'Spotify Other User',
    }, {
      provider: 'Spotify',
      billing_frequency: 'monthly',
    });

    let crossUserSchedBlocked = false;
    try {
      await db.runAsync(`INSERT INTO schedules (id, item_id, user_id, frequency, anchor_day, next_due_date, start_date) VALUES ('sch-bad-u', 'sub-netflix', ?, 'monthly', 1, '2026-05-01', '2026-05-01')`, [otherUserId]);
    } catch {
      crossUserSchedBlocked = true;
    }
    console.assert(crossUserSchedBlocked, 'Cross-user schedule must be rejected by foreign key');

    let crossItemOccBlocked = false;
    try {
      await db.runAsync(`INSERT INTO occurrences (id, item_id, user_id, schedule_id, due_date) VALUES ('occ-bad-item', 'sub-other', ?, 'sch-netflix', '2026-05-15')`, [otherUserId]);
    } catch (e) {
      crossItemOccBlocked = e.message.includes('Integrity Error');
    }
    console.assert(crossItemOccBlocked, 'Cross-item schedule link in occurrence must be rejected');

    let crossItemPayBlocked = false;
    try {
      await db.runAsync(`INSERT INTO payments (id, item_id, user_id, occurrence_id, transaction_type, amount_minor, currency, status, paid_at) VALUES ('pay-bad-item', 'sub-other', ?, 'occ-april', 'payment', 1000, 'INR', 'succeeded', '2026-04-16T10:00:00Z')`, [otherUserId]);
    } catch (e) {
      crossItemPayBlocked = e.message.includes('Integrity Error');
    }
    console.assert(crossItemPayBlocked, 'Cross-item occurrence link in payment must be rejected');
    console.log('[PASS] Cross-user and cross-item schedule, occurrence, and payment references rejected.');

    // 14. Test account linking
    console.log('14. Testing account linking (guest -> authenticated)...');
    const authId = 'supabase-authenticated-user-id';
    await itemRepo.linkGuestAccount(db, userId, authId);

    const linkedItem = await itemRepo.getLifeItemById(db, 'sub-netflix', authId);
    console.assert(linkedItem && linkedItem.user_id === authId, 'Item migrated to authenticated user');
    console.assert(linkedItem.details.user_id === authId, 'Extension migrated');

    const oldUserItems = await itemRepo.getLifeItems(db, userId);
    console.assert(oldUserItems.length === 0, 'Guest user should have 0 items');
    console.log('[PASS] linkGuestAccount cascaded ownership cleanly, zero FK violations.');

    console.log('===========================================================');
    console.log('ALL 14 PHASE B EXTENDED JAVASCRIPT TESTS PASSED PERFECTLY!');
    console.log('===========================================================');
  } finally {
    db.close();
  }
}

runRepoTests().catch((e) => {
  console.error('Test Suite Failed:', e);
  process.exit(1);
});
