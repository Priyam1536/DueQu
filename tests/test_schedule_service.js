// Test Suite: services/scheduleService.js with Real SQLite Engine
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
import { runMigrations } from '../db/migrations.js';
import * as itemRepo from '../db/itemRepository.js';
import * as scheduleService from '../services/scheduleService.js';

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

async function runTests() {
  console.log('===========================================================');
  console.log('TEST SUITE: services/scheduleService.js');
  console.log('===========================================================');

  let passed = 0;
  let failed = 0;
  function assert(condition, message) {
    if (!condition) {
      failed++;
      console.error(`[FAIL] ${message}`);
    } else {
      passed++;
      console.log(`[PASS] ${message}`);
    }
  }

  const db = new SQLiteBridgeDB();
  const userId = 'user-sch-test';

  try {
    await runMigrations(db);
    console.log('[PASS] Migrations initialized.');

    // 1. Create a parent item
    const itemId = 'sub-prime';
    await itemRepo.createLifeItem(db, {
      id: itemId,
      user_id: userId,
      type: 'subscription',
      title: 'Amazon Prime',
    }, {
      provider: 'Amazon',
      price_minor: 149900,
      currency: 'INR',
      billing_frequency: 'yearly',
    });
    assert(true, 'Parent subscription created');

    // 2. Create Schedule
    const schId = await scheduleService.createSchedule(db, {
      itemId,
      userId,
      frequency: 'monthly',
      anchorDay: 31,
      startDate: '2026-01-31',
      nextDueDate: '2026-01-31',
    });
    assert(typeof schId === 'string', 'createSchedule created schedule');

    const activeSch = await scheduleService.getActiveSchedule(db, itemId, userId);
    assert(activeSch !== null && activeSch.id === schId, 'getActiveSchedule returns created schedule');
    assert(activeSch.anchor_day === 31, 'anchor_day stored as 31');

    // 3. Generate occurrences over 90-day window
    const occs1 = await scheduleService.generateOccurrences(db, schId, userId, {
      referenceDate: '2026-01-01',
      lookaheadDays: 90,
    });
    assert(occs1.length === 3, `Generated 3 occurrences (got ${occs1.length})`);
    assert(occs1[0].dueDate === '2026-01-31', 'Occurrence 1 is Jan 31');
    assert(occs1[1].dueDate === '2026-02-28', 'Occurrence 2 is Feb 28 (month-end clamped)');
    assert(occs1[2].dueDate === '2026-03-31', 'Occurrence 3 is Mar 31 (anchor 31 preserved!)');

    // 4. Test Idempotency: re-running generateOccurrences should create 0 new occurrences
    const occs2 = await scheduleService.generateOccurrences(db, schId, userId, {
      referenceDate: '2026-01-01',
      lookaheadDays: 90,
    });
    assert(occs2.length === 0, 'Idempotent re-run created 0 duplicate occurrences');

    // 5. Test Schedule Pause and Resume
    await scheduleService.pauseSchedule(db, schId, userId);
    const paused = await scheduleService.getScheduleById(db, schId, userId);
    assert(paused.is_active === 0, 'Schedule paused (is_active = 0)');

    // Generating on paused schedule creates nothing
    const occsPaused = await scheduleService.generateOccurrences(db, schId, userId, {
      referenceDate: '2026-04-01',
      lookaheadDays: 30,
    });
    assert(occsPaused.length === 0, 'Paused schedule generates 0 occurrences');

    await scheduleService.resumeSchedule(db, schId, userId);
    const resumed = await scheduleService.getScheduleById(db, schId, userId);
    assert(resumed.is_active === 1, 'Schedule resumed (is_active = 1)');

    // 6. Test Schedule Replacement
    const sch2Id = await scheduleService.createSchedule(db, {
      itemId,
      userId,
      frequency: 'quarterly',
      anchorDay: 15,
      startDate: '2026-04-15',
    }, { replaceExisting: true });

    const currentActive = await scheduleService.getActiveSchedule(db, itemId, userId);
    assert(currentActive.id === sch2Id, 'New schedule is now the active one');
    assert(currentActive.frequency === 'quarterly', 'New schedule frequency is quarterly');

    const previousSch = await scheduleService.getScheduleById(db, schId, userId);
    assert(previousSch.is_active === 0, 'Previous schedule was automatically deactivated');

    // 7. Query Occurrences
    const upcoming = await scheduleService.getUpcomingOccurrences(db, userId, {
      itemId,
      fromDate: '2026-01-01',
    });
    assert(upcoming.length === 3, 'getUpcomingOccurrences returns 3 occurrences');
    assert(upcoming[0].settlement_status === 'unpaid', 'Settlement status derived as unpaid');

    const inRange = await scheduleService.getOccurrencesInRange(db, userId, '2026-02-01', '2026-02-28');
    assert(inRange.length === 1 && inRange[0].due_date === '2026-02-28', 'getOccurrencesInRange filtered correctly');

  } catch (err) {
    failed++;
    console.error('[ERROR]', err);
  } finally {
    db.close();
  }

  console.log('===========================================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('===========================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
