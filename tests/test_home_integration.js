// Test Suite: Home Dashboard Real Data Integration with SQLite
import { spawn } from 'child_process';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { runMigrations } from '../db/migrations.js';
import * as itemRepo from '../db/itemRepository.js';
import * as itemService from '../services/itemService.js';
import * as paymentService from '../services/paymentService.js';
import { formatMinorCurrency, toMajorUnits } from '../utils/currencyRegistry.js';
import { todayCivil, addDays, parseCivilDate, daysBetween } from '../utils/scheduleCalculator.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SQLiteBridgeDB {
  constructor(dbPath = ':memory:') {
    this.py = spawn('python', [path.join(__dirname, 'sqlite_bridge.py'), dbPath]);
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

  async execAsync(sql) { return await this.send({ action: 'exec', sql }); }
  async runAsync(sql, params = []) { return await this.send({ action: 'run', sql, params }); }
  async getFirstAsync(sql, params = []) { return await this.send({ action: 'get_first', sql, params }); }
  async getAllAsync(sql, params = []) { return await this.send({ action: 'get_all', sql, params }); }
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

  close() { this.py.kill(); }
}

// Projection logic identical to ItemContext.js
function computeDashboardProjections(items, occurrences, primaryCurrency = 'USD') {
  const unpaidOccurrences = (occurrences || []).filter(
    (occ) => occ.lifecycle_status === 'open' && occ.settlement_status !== 'paid'
  );

  // Metric 1: Monthly recurring commitments run-rate
  const monthlyCommitmentsMinor = items.reduce((acc, it) => {
    if (it.is_archived || it.is_deleted || it.lifecycle_status === 'paused' || it.lifecycle_status === 'cancelled') {
      return acc;
    }
    const minor = it.price_minor || it.amount_minor || it.premium_minor
      || it.details?.price_minor || it.details?.amount_minor || it.details?.premium_amount_minor || 0;
    let freq = it.billing_frequency || it.payment_frequency
      || it.details?.billing_frequency || it.details?.payment_frequency;
    if (!freq) {
      freq = it.type === 'insurance' ? 'yearly' : (it.type === 'warranty' || it.type === 'document') ? 'one_time' : 'monthly';
    }

    if (freq === 'monthly') return acc + minor;
    if (freq === 'yearly') return acc + Math.round(minor / 12);
    if (freq === 'quarterly') return acc + Math.round(minor / 3);
    return acc;
  }, 0);

  const monthlyCommitmentsTotal = toMajorUnits(monthlyCommitmentsMinor, primaryCurrency);
  const monthlyCommitmentsFormatted = formatMinorCurrency(monthlyCommitmentsMinor, primaryCurrency);

  // Metric 2: Upcoming 30-Day Dues
  const today = todayCivil();
  const end30 = addDays(today, 30);
  const upcoming30DaysOccurrences = unpaidOccurrences.filter(
    (occ) => occ.due_date >= today && occ.due_date <= end30
  );

  const upcoming30DaysMinor = upcoming30DaysOccurrences.reduce((acc, occ) => {
    const bal = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
    return acc + bal;
  }, 0);

  const upcoming30DaysTotal = toMajorUnits(upcoming30DaysMinor, primaryCurrency);
  const upcoming30DaysFormatted = formatMinorCurrency(upcoming30DaysMinor, primaryCurrency);
  const upcoming30DaysCount = upcoming30DaysOccurrences.length;

  // Up Next Item
  let upNextItem = null;
  if (unpaidOccurrences.length > 0) {
    const occ = unpaidOccurrences[0];
    const parentItem = items.find((it) => it.id === occ.item_id) || null;
    const nominalMinor = occ.outstanding_balance_minor ?? occ.nominal_amount_minor ?? 0;
    const curr = occ.currency || parentItem?.currency || primaryCurrency;
    const diff = daysBetween(today, occ.due_date);

    let dueText = '';
    if (diff === 0) dueText = 'Due today';
    else if (diff === 1) dueText = 'Due tomorrow';
    else if (diff > 1 && diff <= 6) dueText = `Due in ${diff} days`;
    else if (diff < 0) dueText = `Overdue by ${Math.abs(diff)}d`;
    else {
      const parsed = parseCivilDate(occ.due_date);
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
      dueText = `Due ${monthNames[parsed.month - 1]} ${parsed.day}`;
    }

    let subtitle = '';
    if (occ.item_type === 'subscription') subtitle = parentItem?.details?.plan_name ? `${parentItem.details.plan_name} plan` : 'Monthly subscription';
    else if (occ.item_type === 'bill') subtitle = parentItem?.details?.bill_type ? `${parentItem.details.bill_type} bill` : 'Bill obligation';
    else if (occ.item_type === 'insurance') subtitle = parentItem?.details?.provider ? `${parentItem.details.provider} policy` : 'Insurance renewal';
    else if (occ.item_type === 'warranty') subtitle = 'Warranty expiration';
    else subtitle = parentItem?.notes || 'Active obligation';

    upNextItem = {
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
  }

  // This Week Items (Next 7 days)
  const end7 = addDays(today, 7);
  const dayNames = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

  const thisWeekItems = unpaidOccurrences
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

  return {
    upNextItem,
    monthlyCommitmentsMinor,
    monthlyCommitmentsTotal,
    monthlyCommitmentsFormatted,
    upcoming30DaysMinor,
    upcoming30DaysTotal,
    upcoming30DaysFormatted,
    upcoming30DaysCount,
    thisWeekItems,
  };
}

async function runTests() {
  console.log('===========================================================');
  console.log('TEST SUITE: HOME DASHBOARD REAL DATA INTEGRATION (SQLite)');
  console.log('===========================================================');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`[PASS] ${message}`);
      passed++;
    } else {
      console.error(`[FAIL] ${message}`);
      failed++;
    }
  }

  const testDbFile = path.join(__dirname, 'temp_home_integration.db');
  if (fs.existsSync(testDbFile)) {
    try { fs.unlinkSync(testDbFile); } catch (e) {}
  }

  let db = new SQLiteBridgeDB(testDbFile);
  const userId = '00000000-0000-0000-0000-000000000001';

  try {
    // 1. Run migrations on fresh database
    await runMigrations(db);
    assert(true, 'Database initialized with full schema v1');

    // 2. Empty Database Test (Clean fresh state without demo seeding)
    let items = await itemService.getItems(db, userId, { isDeleted: false, isArchived: false });
    let occurrences = await itemRepo.getOccurrences(db, userId, { lifecycleStatus: 'open', limit: 100 });
    let dashboard = computeDashboardProjections(items, occurrences, 'USD');

    assert(items.length === 0, 'Fresh database contains 0 items (no automatic seeding)');
    assert(occurrences.length === 0, 'Fresh database contains 0 occurrences');
    assert(dashboard.upNextItem === null, 'upNextItem is null on fresh database');
    assert(dashboard.monthlyCommitmentsFormatted === '$0.00', 'monthlyCommitmentsFormatted is $0.00');
    assert(dashboard.upcoming30DaysCount === 0, 'upcoming30DaysCount is 0');
    assert(dashboard.upcoming30DaysFormatted === '$0.00', 'upcoming30DaysFormatted is $0.00');
    assert(dashboard.thisWeekItems.length === 0, 'thisWeekItems is empty on fresh database');

    // 3. Create items of different types
    const today = todayCivil();

    // 3a. Subscription: Netflix Premium $19.99 monthly (starts today)
    const netflix = await itemService.createItem(
      db,
      { userId, title: 'Netflix Premium', type: 'subscription', category: 'subscription', notes: 'Family 4K plan' },
      { price_minor: 1999, currency: 'USD', billing_frequency: 'monthly', plan_name: 'Premium 4K' },
      { frequency: 'monthly', startDate: today, nominalAmountMinor: 1999, currency: 'USD' }
    );
    assert(netflix.id !== undefined, 'Subscription created (Netflix Premium)');

    // 3b. Bill: Electricity utility $86.40 monthly (due in 2 days)
    const electricityDate = addDays(today, 2);
    const electricity = await itemService.createItem(
      db,
      { userId, title: 'Electricity bill', type: 'bill', category: 'bill', notes: 'City power & electric utility' },
      { bill_type: 'utility', amount_minor: 8640, currency: 'USD', is_autopay: 1, due_day_of_month: parseCivilDate(electricityDate).day },
      { frequency: 'monthly', startDate: electricityDate, nominalAmountMinor: 8640, currency: 'USD' }
    );
    assert(electricity.id !== undefined, 'Bill created (Electricity bill, $86.40)');

    // 3c. Insurance: Allianz Home $142.00 yearly (due in 4 days)
    const insDate = addDays(today, 4);
    const insurance = await itemService.createItem(
      db,
      { userId, title: 'Home insurance', type: 'insurance', category: 'insurance', notes: 'Annual home policy renewal' },
      { provider: 'Allianz', policy_type: 'home', premium_amount_minor: 14200, premium_currency: 'USD', coverage_start_date: today, coverage_end_date: addDays(today, 365) },
      { frequency: 'yearly', startDate: insDate, nominalAmountMinor: 14200, currency: 'USD' }
    );
    assert(insurance.id !== undefined, 'Insurance created (Home insurance, $142.00 yearly)');

    // 3d. Warranty: MacBook Pro (one-time warranty, 24 months)
    const warranty = await itemService.createItem(
      db,
      { userId, title: 'MacBook Pro 16', type: 'warranty', category: 'warranty', notes: 'AppleCare+ Coverage' },
      { product_name: 'MacBook Pro 16', purchase_date: today, coverage_duration_months: 24, expiry_date: addDays(today, 730) },
      null
    );
    assert(warranty.id !== undefined, 'Warranty created (MacBook Pro 16, no recurring payment)');

    // 4. Query live SQLite data and compute dashboard projections
    items = await itemService.getItems(db, userId, { isDeleted: false, isArchived: false });
    occurrences = await itemRepo.getOccurrences(db, userId, { lifecycleStatus: 'open', limit: 100 });
    dashboard = computeDashboardProjections(items, occurrences, 'USD');

    assert(items.length === 4, `Items count is 4 (got ${items.length})`);
    assert(occurrences.length === 7, `Open occurrences count is 7 in lookahead window (got ${occurrences.length})`);

    // 5. Verify "Up Next" item connects to earliest unpaid occurrence
    assert(dashboard.upNextItem !== null, 'upNextItem is populated');
    assert(dashboard.upNextItem.title === 'Netflix Premium', `upNextItem title is Netflix Premium (got ${dashboard.upNextItem?.title})`);
    assert(dashboard.upNextItem.amountFormatted === '$19.99', `upNextItem amountFormatted is $19.99 (got ${dashboard.upNextItem?.amountFormatted})`);
    assert(dashboard.upNextItem.dueText === 'Due today', `upNextItem dueText is Due today (got ${dashboard.upNextItem?.dueText})`);
    assert(dashboard.upNextItem.item !== null && dashboard.upNextItem.item.id === netflix.id, 'upNextItem links directly to parent item');

    // 6. Verify Insights metrics separation:
    // Monthly commitments run-rate:
    // Netflix ($19.99) + Electricity ($86.40) + Allianz (yearly 14200 / 12 = 1183 -> $11.83) = 1999 + 8640 + 1183 = 11822 ($118.22)
    assert(dashboard.monthlyCommitmentsMinor === 11822, `monthlyCommitmentsMinor is 11822 (got ${dashboard.monthlyCommitmentsMinor})`);
    assert(dashboard.monthlyCommitmentsFormatted === '$118.22', `monthlyCommitmentsFormatted is $118.22 (got ${dashboard.monthlyCommitmentsFormatted})`);

    // Upcoming 30-Day Dues:
    // Netflix m0 (1999) + Electricity m0 (8640) + Allianz y0 (14200) + Netflix m1 (1999) = 26838 ($268.38)
    assert(dashboard.upcoming30DaysCount === 4, `upcoming30DaysCount is 4 (got ${dashboard.upcoming30DaysCount})`);
    assert(dashboard.upcoming30DaysMinor === 26838, `upcoming30DaysMinor is 26838 (got ${dashboard.upcoming30DaysMinor})`);
    assert(dashboard.upcoming30DaysFormatted === '$268.38', `upcoming30DaysFormatted is $268.38 (got ${dashboard.upcoming30DaysFormatted})`);
    assert(dashboard.monthlyCommitmentsFormatted !== dashboard.upcoming30DaysFormatted, 'Monthly commitments ($118.22) and Upcoming 30-Day dues ($268.38) are distinct');

    // 7. Verify "This Week" items:
    assert(dashboard.thisWeekItems.length === 3, `thisWeekItems has 3 items in the 7-day window (got ${dashboard.thisWeekItems.length})`);
    assert(dashboard.thisWeekItems[0].title === 'Netflix Premium', 'First week item is Netflix Premium (today)');
    assert(dashboard.thisWeekItems[1].title === 'Electricity bill', 'Second week item is Electricity bill (+2d)');
    assert(dashboard.thisWeekItems[2].title === 'Home insurance', 'Third week item is Home insurance (+4d)');
    assert(dashboard.thisWeekItems[0].dayNumber !== undefined, 'Day number is present on timeline badge');
    assert(dashboard.thisWeekItems[0].dayOfWeek !== undefined, 'Day of week is present on timeline badge');
    assert(dashboard.thisWeekItems[1].meta.includes('Auto-pay'), 'Auto-pay meta label preserved on bill');

    // 8. Test Payment & Settlement Action: Mark earliest occurrence as Paid
    const netflixOccurrence = occurrences.find((o) => o.item_id === netflix.id);
    assert(netflixOccurrence !== undefined, 'Found Netflix occurrence');

    // Call paymentService.recordPayment with exact signature: db, occurrenceId, userId, paymentData
    await paymentService.recordPayment(db, netflixOccurrence.occurrence_id, userId, {
      itemId: netflix.id,
      amountMinor: netflixOccurrence.nominal_amount_minor,
      currency: 'USD',
      status: 'succeeded',
      paymentMethod: 'app_manual',
      notes: 'Marked paid from LifeOS app',
    });

    // Re-query live data
    items = await itemService.getItems(db, userId, { isDeleted: false, isArchived: false });
    occurrences = await itemRepo.getOccurrences(db, userId, { lifecycleStatus: 'open', limit: 100 });
    dashboard = computeDashboardProjections(items, occurrences, 'USD');

    assert(occurrences.length === 6, `Open occurrences dropped to 6 after payment (got ${occurrences.length})`);
    assert(dashboard.upNextItem.title === 'Electricity bill', `upNextItem advanced to next unpaid item: Electricity bill (got ${dashboard.upNextItem?.title})`);
    assert(dashboard.upNextItem.dueText === 'Due in 2 days', `upNextItem dueText is Due in 2 days (got ${dashboard.upNextItem?.dueText})`);
    assert(dashboard.upcoming30DaysCount === 3, `upcoming30DaysCount dropped to 3 (got ${dashboard.upcoming30DaysCount})`);
    assert(dashboard.upcoming30DaysMinor === 24839, `upcoming30DaysMinor dropped to 24839 (got ${dashboard.upcoming30DaysMinor})`);
    assert(dashboard.upcoming30DaysFormatted === '$248.39', `upcoming30DaysFormatted updated to $248.39 (got ${dashboard.upcoming30DaysFormatted})`);

    // 9. Test Persistence Across Simulated Application Restart (Close & Reopen DB file)
    db.close();
    db = new SQLiteBridgeDB(testDbFile);

    const reloadedItems = await itemService.getItems(db, userId, { isDeleted: false, isArchived: false });
    const reloadedOccurrences = await itemRepo.getOccurrences(db, userId, { lifecycleStatus: 'open', limit: 100 });
    const reloadedDashboard = computeDashboardProjections(reloadedItems, reloadedOccurrences, 'USD');

    assert(reloadedItems.length === 4, `All 4 items persisted across DB restart (got ${reloadedItems.length})`);
    assert(reloadedOccurrences.length === 6, `Paid occurrence remained settled across DB restart (open: ${reloadedOccurrences.length})`);
    assert(reloadedDashboard.upNextItem.title === 'Electricity bill', 'upNextItem persisted across DB restart');
    assert(reloadedDashboard.monthlyCommitmentsFormatted === '$118.22', 'monthlyCommitmentsFormatted persisted across DB restart');

    // 10. Test Edit Item
    await itemService.updateItem(db, electricity.id, userId, { title: 'City Electric & Power' }, { amount_minor: 9500 });
    items = await itemService.getItems(db, userId, { isDeleted: false, isArchived: false });
    const updatedElectric = items.find((it) => it.id === electricity.id);
    assert(updatedElectric.title === 'City Electric & Power', 'Item title updated');

    // 11. Test Delete Item
    await itemService.deleteItem(db, insurance.id, userId);
    items = await itemService.getItems(db, userId, { isDeleted: false, isArchived: false });
    occurrences = await itemRepo.getOccurrences(db, userId, { lifecycleStatus: 'open', limit: 100 });
    dashboard = computeDashboardProjections(items, occurrences, 'USD');

    assert(items.length === 3, `Items count dropped to 3 after deletion (got ${items.length})`);
    assert(!items.some((it) => it.id === insurance.id), 'Deleted item excluded from active items');
    assert(dashboard.thisWeekItems.length === 1, `thisWeekItems updated after deletion (got ${dashboard.thisWeekItems.length})`);

  } catch (err) {
    console.error('Unhandled test failure:', err);
    failed++;
  } finally {
    db.close();
    if (fs.existsSync(testDbFile)) {
      try { fs.unlinkSync(testDbFile); } catch (e) {}
    }
  }

  console.log('===========================================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('===========================================================');

  if (failed > 0) process.exit(1);
}

runTests();
