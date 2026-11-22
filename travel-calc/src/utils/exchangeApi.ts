import { STATIC_USD_RATES } from '../data/currencies';
import { MESSAGES, type Locale } from '../i18n';
import {
  type CachedRateEntry,
  type RateSource,
  getCachedRate,
  saveCachedRate,
} from './storage';

export interface RateFetchResult {
  rate: number;
  apiDate: string;
  fetchedAt: string;
  fromCache: boolean;
  source: RateSource;
}

interface FrankfurterResponse {
  amount: number;
  base: string;
  date: string;
  rates: Record<string, number>;
}

interface OpenErApiResponse {
  result: string;
  time_last_update_utc?: string;
  rates?: Record<string, number>;
}

function getStaticFallbackRate(base: string, target: string): number {
  if (base === target) return 1;
  const baseUsd = STATIC_USD_RATES[base];
  const targetUsd = STATIC_USD_RATES[target];
  if (!baseUsd || !targetUsd) return 1;
  return targetUsd / baseUsd;
}

export function getInitialRateState(base: string, target: string): RateFetchResult {
  if (base === target) {
    return {
      rate: 1,
      apiDate: new Date().toISOString().slice(0, 10),
      fetchedAt: new Date().toISOString(),
      fromCache: false,
      source: 'frankfurter',
    };
  }

  const cached = getCachedRate(base, target);
  if (cached) {
    return {
      rate: cached.rate,
      apiDate: cached.apiDate,
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      source: cached.source,
    };
  }

  return {
    rate: getStaticFallbackRate(base, target),
    apiDate: '参考値',
    fetchedAt: '',
    fromCache: true,
    source: 'static',
  };
}

export async function fetchExchangeRate(
  base: string,
  target: string,
  signal?: AbortSignal,
): Promise<RateFetchResult> {
  if (base === target) {
    return {
      rate: 1,
      apiDate: new Date().toISOString().slice(0, 10),
      fetchedAt: new Date().toISOString(),
      fromCache: false,
      source: 'frankfurter',
    };
  }

  const nowIso = new Date().toISOString();

  // 1. Primary API: api.frankfurter.dev
  try {
    const url = `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(base)}&symbols=${encodeURIComponent(target)}`;
    const res = await fetch(url, { signal, cache: 'no-store' });

    if (res.ok) {
      const data = (await res.json()) as FrankfurterResponse;
      const rate = data.rates?.[target];
      if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
        const entry: CachedRateEntry = {
          base,
          target,
          rate,
          apiDate: data.date ?? nowIso.slice(0, 10),
          fetchedAt: nowIso,
          source: 'frankfurter',
        };
        saveCachedRate(entry);
        return {
          rate: entry.rate,
          apiDate: entry.apiDate,
          fetchedAt: entry.fetchedAt,
          fromCache: false,
          source: 'frankfurter',
        };
      }
    }

    // 2. Secondary API if Frankfurter does not cover the pair (e.g. TWD)
    if (res.status === 404 || res.status === 422) {
      const fallbackUrl = `https://open.er-api.com/v6/latest/${encodeURIComponent(base)}`;
      const erRes = await fetch(fallbackUrl, { signal, cache: 'no-store' });
      if (erRes.ok) {
        const erData = (await erRes.json()) as OpenErApiResponse;
        const rate = erData.rates?.[target];
        if (typeof rate === 'number' && Number.isFinite(rate) && rate > 0) {
          const entry: CachedRateEntry = {
            base,
            target,
            rate,
            apiDate: nowIso.slice(0, 10),
            fetchedAt: nowIso,
            source: 'fallback-api',
          };
          saveCachedRate(entry);
          return {
            rate: entry.rate,
            apiDate: entry.apiDate,
            fetchedAt: entry.fetchedAt,
            fromCache: false,
            source: 'fallback-api',
          };
        }
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    // Network error / offline -> fall through to cache
  }

  // 3. Offline / Failure -> LocalStorage Cache
  const cached = getCachedRate(base, target);
  if (cached) {
    return {
      rate: cached.rate,
      apiDate: cached.apiDate,
      fetchedAt: cached.fetchedAt,
      fromCache: true,
      source: cached.source,
    };
  }

  // 4. First-run offline fallback
  return {
    rate: getStaticFallbackRate(base, target),
    apiDate: '参考値',
    fetchedAt: '',
    fromCache: true,
    source: 'static',
  };
}

export function formatFetchedTimestamp(iso: string, locale: Locale = 'ja'): string {
  if (!iso) return MESSAGES[locale].offlineUnfetched;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return locale === 'en' ? 'N/A' : '未取得';
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');
  return `${mm}/${dd} ${hh}:${min}`;
}

export function formatUnitRate(rate: number): string {
  if (!Number.isFinite(rate)) return '—';
  if (rate >= 100) return rate.toFixed(2);
  if (rate >= 1) return rate.toFixed(4).replace(/\.?0+$/, '');
  return rate.toFixed(6).replace(/\.?0+$/, '');
}
