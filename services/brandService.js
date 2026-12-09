// Centralized Service Provider Brand Resolution Service
// Resolves manual provider/item names into verified domains & logo URLs with:
// 1. Curated Indian & International directory (with ambiguity handling & aliases)
// 2. Debounced external brand-search fallback (no secret keys in client)
// 3. In-memory + AsyncStorage caching

import AsyncStorage from '@react-native-async-storage/async-storage';
import { BRAND_DIRECTORY, GENERIC_NON_BRANDS } from '../data/brandDirectory.js';

const CACHE_STORAGE_KEY = '@duequ_brand_cache_v1';
const CACHE_TTL_HIT_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
const CACHE_TTL_MISS_MS = 24 * 60 * 60 * 1000; // 24 hours
const API_TIMEOUT_MS = 3500;

const memoryCache = new Map();
let cacheHydrated = false;

export const EMPTY_BRAND = {
  brandName: null,
  brandDomain: null,
  brandLogoUrl: null,
  brandSource: 'none',
};

export function normalizeBrandQuery(raw) {
  if (!raw || typeof raw !== 'string') return '';
  return raw
    .trim()
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9.+&\-\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Builds a logo URL for a verified domain.
 * Uses Logo.dev publishable CDN if EXPO_PUBLIC_LOGO_DEV_TOKEN is configured,
 * otherwise uses Google's high-res favicon/brand icon service (zero secret keys).
 */
export function buildLogoUrl(domain) {
  if (!domain || typeof domain !== 'string') return null;
  const cleanDomain = domain.trim().toLowerCase();
  if (!cleanDomain.includes('.')) return null;

  const logoDevToken =
    typeof process !== 'undefined' && process.env
      ? process.env.EXPO_PUBLIC_LOGO_DEV_TOKEN
      : null;

  if (logoDevToken && logoDevToken.trim()) {
    return `https://img.logo.dev/${encodeURIComponent(cleanDomain)}?token=${encodeURIComponent(logoDevToken.trim())}&size=128&format=png`;
  }

  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=128`;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Matches a normalized query against the curated directory.
 * Prioritizes exact matches and longer, more specific aliases so ambiguous names
 * (e.g. "Amazon Prime" vs "Amazon", "HDFC ERGO" vs "HDFC Bank") resolve accurately.
 */
export function matchCuratedDirectory(rawQuery) {
  const q = normalizeBrandQuery(rawQuery);
  if (!q || q.length < 2 || GENERIC_NON_BRANDS.has(q)) {
    return null;
  }

  let bestMatch = null;
  let bestScore = 0;

  for (const entry of BRAND_DIRECTORY) {
    for (const alias of entry.aliases) {
      const normAlias = normalizeBrandQuery(alias);
      if (!normAlias) continue;

      let score = 0;
      if (q === normAlias) {
        // Exact match gets highest score, boosted by alias length
        score = 1000 + normAlias.length;
      } else if (normAlias.length >= 3) {
        // Word-boundary containment (e.g. "Netflix 4K" -> netflix, "BSES Rajdhani Bill" -> bses rajdhani)
        const boundaryRegex = new RegExp(`(^|\\s)${escapeRegExp(normAlias)}(\\s|$)`);
        if (boundaryRegex.test(q)) {
          score = 500 + normAlias.length * 2;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestMatch = entry;
      }
    }
  }

  if (!bestMatch) return null;

  return {
    brandName: bestMatch.name,
    brandDomain: bestMatch.domain,
    brandLogoUrl: buildLogoUrl(bestMatch.domain),
    brandSource: 'directory',
  };
}

/**
 * Synchronous fast-path resolution (curated directory + memory cache).
 */
export function resolveBrandSync(rawQuery) {
  const q = normalizeBrandQuery(rawQuery);
  if (!q || q.length < 2 || GENERIC_NON_BRANDS.has(q)) {
    return { ...EMPTY_BRAND };
  }

  const cached = memoryCache.get(q);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const dirMatch = matchCuratedDirectory(q);
  if (dirMatch) {
    memoryCache.set(q, { value: dirMatch, expiresAt: Date.now() + CACHE_TTL_HIT_MS });
    return dirMatch;
  }

  return { ...EMPTY_BRAND };
}

async function hydrateCache() {
  if (cacheHydrated) return;
  cacheHydrated = true;
  try {
    const raw = await AsyncStorage.getItem(CACHE_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    const now = Date.now();
    for (const [k, v] of Object.entries(parsed)) {
      if (v && v.expiresAt > now && v.value) {
        memoryCache.set(k, v);
      }
    }
  } catch {
    // Ignore storage errors (e.g. in Node test environments)
  }
}

async function persistCacheEntry(key, entry) {
  memoryCache.set(key, entry);
  try {
    const obj = {};
    const now = Date.now();
    let count = 0;
    for (const [k, v] of memoryCache.entries()) {
      if (v && v.expiresAt > now) {
        obj[k] = v;
        count += 1;
        if (count >= 200) break;
      }
    }
    await AsyncStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // Ignore storage errors
  }
}

function isConfidentApiMatch(query, candidateName, candidateDomain) {
  const q = normalizeBrandQuery(query);
  const name = normalizeBrandQuery(candidateName || '');
  const domainRoot = (candidateDomain || '').toLowerCase().split('.')[0];

  if (!q || (!name && !domainRoot)) return false;

  const qTokens = q.split(' ').filter((t) => t.length >= 2);
  if (qTokens.length === 0) return false;

  // Accept if the primary token matches start of company name or domain root
  const firstToken = qTokens[0];
  if (name.startsWith(firstToken) || domainRoot.startsWith(firstToken)) {
    return true;
  }
  if (name.includes(q) || q.includes(name)) {
    return true;
  }
  return false;
}

/**
 * Resolves a service provider name asynchronously:
 * 1. Generic non-brand guard
 * 2. Memory + persistent cache
 * 3. Curated Indian & international directory
 * 4. External company-to-domain search API fallback (with timeout & confidence check)
 */
export async function resolveBrand(rawQuery, { skipApi = false } = {}) {
  const q = normalizeBrandQuery(rawQuery);
  if (!q || q.length < 2 || GENERIC_NON_BRANDS.has(q)) {
    return { ...EMPTY_BRAND };
  }

  await hydrateCache();

  const cached = memoryCache.get(q);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const dirMatch = matchCuratedDirectory(q);
  if (dirMatch) {
    await persistCacheEntry(q, {
      value: dirMatch,
      expiresAt: Date.now() + CACHE_TTL_HIT_MS,
    });
    return dirMatch;
  }

  if (skipApi || q.length < 3 || typeof fetch !== 'function') {
    return { ...EMPTY_BRAND };
  }

  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId = controller ? setTimeout(() => controller.abort(), API_TIMEOUT_MS) : null;

  try {
    const url = `https://autocomplete.clearbit.com/v1/companies/suggest?query=${encodeURIComponent(q)}`;
    const response = await fetch(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller ? controller.signal : undefined,
    });

    if (!response.ok) {
      throw new Error(`Brand API HTTP ${response.status}`);
    }

    const suggestions = await response.json();
    if (Array.isArray(suggestions) && suggestions.length > 0) {
      const confident = suggestions.find((s) =>
        isConfidentApiMatch(q, s?.name, s?.domain)
      );

      if (confident && confident.domain) {
        const result = {
          brandName: confident.name || rawQuery.trim(),
          brandDomain: confident.domain.toLowerCase(),
          brandLogoUrl: buildLogoUrl(confident.domain),
          brandSource: 'search_api',
        };
        await persistCacheEntry(q, {
          value: result,
          expiresAt: Date.now() + CACHE_TTL_HIT_MS,
        });
        return result;
      }
    }

    // Cache negative result briefly to avoid repeated calls
    await persistCacheEntry(q, {
      value: { ...EMPTY_BRAND },
      expiresAt: Date.now() + CACHE_TTL_MISS_MS,
    });
    return { ...EMPTY_BRAND };
  } catch {
    return { ...EMPTY_BRAND };
  } finally {
    if (timeoutId) clearTimeout(timeoutId);
  }
}

export function clearBrandCache() {
  memoryCache.clear();
}
