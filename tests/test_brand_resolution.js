import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runMigrations } from '../db/migrations.js';
import * as itemService from '../services/itemService.js';
import {
  resolveBrand,
  resolveBrandSync,
  clearBrandCache,
} from '../services/brandService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class SQLiteBridgeDB {
  constructor(dbPath = ':memory:') {
    this.py = spawn('python', [path.join(__dirname, 'sqlite_bridge.py'), dbPath]);
    this.pending = [];
    this.buffer = '';

    this.py.stdout.on('data', (chunk) => {
      this.buffer += chunk.toString();
      const lines = this.buffer.split('\n');
      this.buffer = lines.pop();
      for (const line of lines) {
        if (!line.trim()) continue;
        const cb = this.pending.shift();
        if (cb) cb(JSON.parse(line));
      }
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
    return await fn();
  }
  close() {
    this.py.kill();
  }
}

let passed = 0;
let failed = 0;

async function test(name, fn) {
  try {
    await fn();
    console.log(`[PASS] ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`[FAIL] ${name}: ${err.message}`);
    failed += 1;
  }
}

async function run() {
  console.log('===========================================================');
  console.log('TEST SUITE: DueQu Service Provider Brand Resolution & DB v2');
  console.log('===========================================================');

  clearBrandCache();

  await test('Known provider: Netflix resolves to netflix.com', async () => {
    const res = resolveBrandSync('Netflix');
    assert.equal(res.brandName, 'Netflix');
    assert.equal(res.brandDomain, 'netflix.com');
    assert.equal(res.brandSource, 'directory');
    assert.ok(res.brandLogoUrl && res.brandLogoUrl.includes('netflix.com'));
  });

  await test('Known provider: BSES resolves to bsesdelhi.com', async () => {
    const res = resolveBrandSync('BSES Rajdhani');
    assert.equal(res.brandName, 'BSES');
    assert.equal(res.brandDomain, 'bsesdelhi.com');
  });

  await test('Known provider: Navi health resolves to navi.com', async () => {
    const res = resolveBrandSync('Navi health');
    assert.equal(res.brandName, 'Navi');
    assert.equal(res.brandDomain, 'navi.com');
  });

  await test('Provider alias: Max Bupa resolves to current Niva Bupa (nivabupa.com)', async () => {
    const res = resolveBrandSync('Max Bupa');
    assert.equal(res.brandName, 'Niva Bupa');
    assert.equal(res.brandDomain, 'nivabupa.com');
  });

  await test('Ambiguous names: Amazon Prime vs Amazon resolve distinctly', async () => {
    const prime = resolveBrandSync('Amazon Prime');
    const primeVideo = resolveBrandSync('Prime Video');
    const amazon = resolveBrandSync('Amazon');
    assert.equal(prime.brandDomain, 'primevideo.com');
    assert.equal(primeVideo.brandDomain, 'primevideo.com');
    assert.equal(amazon.brandDomain, 'amazon.in');
  });

  await test('Ambiguous names: HDFC ERGO vs HDFC Bank resolve distinctly', async () => {
    const ergo = resolveBrandSync('HDFC ERGO');
    const bank = resolveBrandSync('HDFC Bank');
    assert.equal(ergo.brandDomain, 'hdfcergo.com');
    assert.equal(bank.brandDomain, 'hdfcbank.com');
  });

  await test('Generic non-brands & unknown names return none (initials fallback)', async () => {
    const rent = await resolveBrand('Rent', { skipApi: true });
    const elec = await resolveBrand('Electricity', { skipApi: true });
    const unknown = await resolveBrand('My Local Neighborhood Gym', { skipApi: true });
    assert.equal(rent.brandDomain, null);
    assert.equal(elec.brandDomain, null);
    assert.equal(unknown.brandDomain, null);
    assert.equal(unknown.brandSource, 'none');
  });

  await test('External API fallback resolves unknown provider & caches result', async () => {
    clearBrandCache();
    let fetchCalls = 0;
    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      fetchCalls += 1;
      return {
        ok: true,
        json: async () => [{ name: 'Linear', domain: 'linear.app' }],
      };
    };

    try {
      const first = await resolveBrand('Linear');
      assert.equal(first.brandName, 'Linear');
      assert.equal(first.brandDomain, 'linear.app');
      assert.equal(first.brandSource, 'search_api');
      assert.equal(fetchCalls, 1);

      const second = await resolveBrand('Linear');
      assert.equal(second.brandDomain, 'linear.app');
      assert.equal(fetchCalls, 1, 'Expected cached result without second API call');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  await test('Slow/failing external API degrades gracefully to none', async () => {
    clearBrandCache();
    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => {
      throw new Error('Network timeout');
    };

    try {
      const res = await resolveBrand('SomeUnknownCompanyXYZ');
      assert.equal(res.brandDomain, null);
      assert.equal(res.brandSource, 'none');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  await test('Irrelevant API suggestion is rejected to prevent wrong logo', async () => {
    clearBrandCache();
    const origFetch = globalThis.fetch;
    globalThis.fetch = async () => ({
      ok: true,
      json: async () => [{ name: 'Unrelated Corp', domain: 'unrelated.com' }],
    });

    try {
      const res = await resolveBrand('Zyxwvut Provider');
      assert.equal(res.brandDomain, null);
      assert.equal(res.brandSource, 'none');
    } finally {
      globalThis.fetch = origFetch;
    }
  });

  const testDbPath = path.join(__dirname, 'temp_brand_test.db');
  await new Promise((r) => setTimeout(r, 200));
  for (const suffix of ['', '-shm', '-wal']) {
    if (fs.existsSync(testDbPath + suffix)) {
      try { fs.unlinkSync(testDbPath + suffix); } catch {}
    }
  }

  await test('SQLite v2 migration persists brand identity across create, edit, and restart', async () => {
    const db = new SQLiteBridgeDB(testDbPath);
    try {
      await runMigrations(db);
      const userId = 'brand-test-user-1';
      const initialBrand = resolveBrandSync('Netflix');

      const created = await itemService.createItem(
        db,
        {
          userId,
          type: 'subscription',
          title: 'Netflix',
          category: 'subscription',
          brand_name: initialBrand.brandName,
          brand_domain: initialBrand.brandDomain,
          brand_logo_url: initialBrand.brandLogoUrl,
          brand_source: initialBrand.brandSource,
        },
        { price_minor: 64900, currency: 'INR', billing_frequency: 'monthly' }
      );

      assert.equal(created.brand_domain, 'netflix.com');
      assert.equal(created.brand_name, 'Netflix');

      const newBrand = resolveBrandSync('Spotify');
      const updated = await itemService.updateItem(
        db,
        created.id,
        userId,
        {
          title: 'Spotify',
          brand_name: newBrand.brandName,
          brand_domain: newBrand.brandDomain,
          brand_logo_url: newBrand.brandLogoUrl,
          brand_source: newBrand.brandSource,
        },
        { price_minor: 11900 }
      );

      assert.equal(updated.title, 'Spotify');
      assert.equal(updated.brand_domain, 'spotify.com');
      db.close();

      // Simulate app restart
      const db2 = new SQLiteBridgeDB(testDbPath);
      try {
        await runMigrations(db2);
        const reloaded = await itemService.getItemById(db2, created.id, userId);
        assert.equal(reloaded.brand_domain, 'spotify.com');
        assert.equal(reloaded.brand_name, 'Spotify');
        assert.ok(reloaded.brand_logo_url.includes('spotify.com'));
      } finally {
        db2.close();
      }
    } finally {
      db.close();
    }
  });

  await new Promise((r) => setTimeout(r, 200));
  for (const suffix of ['', '-shm', '-wal']) {
    if (fs.existsSync(testDbPath + suffix)) {
      try { fs.unlinkSync(testDbPath + suffix); } catch {}
    }
  }

  console.log('===========================================================');
  console.log(`TOTAL: ${passed + failed} | PASSED: ${passed} | FAILED: ${failed}`);
  console.log('===========================================================');
  if (failed > 0) process.exit(1);
}

run();
