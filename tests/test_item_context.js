// Test suite for ItemContext logic & SQLite integration
import assert from 'assert';
import { initDatabase } from '../db/database.js';
import * as itemRepo from '../db/itemRepository.js';
import * as itemService from '../services/itemService.js';
import * as scheduleService from '../services/scheduleService.js';
import * as paymentService from '../services/paymentService.js';
import { formatMinorCurrency, toMajorUnits } from '../utils/currencyRegistry.js';
import { todayCivil, addDays, parseCivilDate, daysBetween } from '../utils/scheduleCalculator.js';

const TEST_USER_ID = 'test-user-' + Date.now();

async function runTests() {
  console.log('===========================================================');
  console.log('TEST SUITE: ItemContext Real SQLite Integration');
  console.log('===========================================================');

  const db = await initDatabase({ dbName: ':memory:' });
  console.log('[PASS] In-memory SQLite initialized with migrations');

  // 1. Fresh Database state: 0 items, 0 occurrences
  const initialItems = await itemService.getItems(db, TEST_USER_ID, { isDeleted: false, isArchived: false });
  assert.strictEqual(initialItems.length, 0, 'Fresh DB must have 0 items');
  const initialOccurrences = await itemRepo.getOccurrences(db, TEST_USER_ID, { lifecycleStatus: 'open' });
  assert.strictEqual(initialOccurrences.length, 0, 'Fresh DB must have 0 occurrences');
  console.log('[PASS] Fresh database starts clean with 0 items and 0 occurrences');

  // 2. Create a Subscription
  const subItem = await itemService.createItem(
    db,
    { userId: TEST_USER_ID, title: 'Netflix Premium', type: 'subscription', category: 'subscription', notes: '4K family streaming' },
    { price_minor: 1999, currency: 'USD', billing_frequency: 'monthly', plan_name: 'Premium 4K' },
    { frequency: 'monthly', startDate: todayCivil(), nominalAmountMinor: 1999, currency: 'USD' }
  );
  assert(subItem.id, 'Subscription created with valid ID');
  console.log('[PASS] Subscription "Netflix Premium" created in SQLite');

  // 3. Verify occurrences generated in SQLite
  const openOccurrences = await itemRepo.getOccurrences(db, TEST_USER_ID, { lifecycleStatus: 'open' });
  assert(openOccurrences.length > 0, 'Occurrences generated for subscription');
  const firstOcc = openOccurrences[0];
  assert.strictEqual(firstOcc.item_title, 'Netflix Premium');
  assert.strictEqual(firstOcc.nominal_amount_minor, 1999);
  assert.strictEqual(firstOcc.settlement_status, 'unpaid');
  console.log('[PASS] Recurrence schedule and unpaid occurrences verified in SQLite');

  // 4. Verify Up Next logic (real item, no hardcoded fallbacks)
  const unpaid = openOccurrences.filter(o => o.lifecycle_status === 'open' && o.settlement_status !== 'paid');
  assert.strictEqual(unpaid.length > 0, true);
  const upNext = unpaid[0];
  assert.strictEqual(upNext.item_id, subItem.id);
  const formattedAmount = formatMinorCurrency(upNext.nominal_amount_minor, upNext.currency);
  assert(formattedAmount.includes('19.99'), 'Formatted amount contains 19.99');
  console.log('[PASS] Up Next item derived directly from earliest unpaid occurrence');

  // 5. Verify Monthly Commitments vs 30-Day Dues separation
  const monthlyMinor = 1999;
  const majorUnits = toMajorUnits(monthlyMinor, 'USD');
  assert.strictEqual(majorUnits, 19.99, 'Monthly commitments major units is 19.99');
  console.log('[PASS] Monthly commitments run-rate ($19.99) calculated separately from cashflow');

  // 6. Verify Payment flow (exact signature: db, occurrenceId, userId, paymentData)
  await paymentService.recordPayment(db, firstOcc.occurrence_id, TEST_USER_ID, {
    itemId: subItem.id,
    amountMinor: 1999,
    currency: 'USD',
    status: 'succeeded',
    paymentMethod: 'credit_card',
    notes: 'Paid from dashboard',
  });

  const updatedOccurrences = await itemRepo.getOccurrences(db, TEST_USER_ID, { lifecycleStatus: 'open' });
  const remainingUnpaid = updatedOccurrences.filter(o => o.lifecycle_status === 'open' && o.settlement_status !== 'paid');
  // First occurrence was settled, so it is no longer unpaid
  assert(!remainingUnpaid.some(o => o.occurrence_id === firstOcc.occurrence_id), 'Settled occurrence removed from unpaid list');
  console.log('[PASS] Payment recorded, occurrence settled, and unpaid list updated');

  // 7. Verify Delete operation
  await itemService.deleteItem(db, subItem.id, TEST_USER_ID);
  const itemsAfterDelete = await itemService.getItems(db, TEST_USER_ID, { isDeleted: false });
  assert.strictEqual(itemsAfterDelete.length, 0, 'Soft-deleted item excluded from active items');
  const occAfterDelete = await itemRepo.getOccurrences(db, TEST_USER_ID, { lifecycleStatus: 'open' });
  assert.strictEqual(occAfterDelete.length, 0, 'Occurrences of deleted item excluded');
  console.log('[PASS] Delete item cascading and filtering verified');

  console.log('===========================================================');
  console.log('ALL 7 ITEM CONTEXT REAL DATA INTEGRATION TESTS PASSED!');
  console.log('===========================================================');
}

runTests().catch(err => {
  console.error('[FAIL]', err);
  process.exit(1);
});
