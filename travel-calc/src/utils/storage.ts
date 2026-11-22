import type { Locale } from '../i18n';

export type InputDirection = 'travel_to_home' | 'home_to_travel';

export interface AppSettings {
  homeCurrency: string;
  travelCurrency: string;
  direction: InputDirection;
  feeEnabled: boolean;
  feeRate: number;
  locale: Locale;
  memoryValue: number;
}

export type RateSource = 'frankfurter' | 'fallback-api' | 'static';

export interface CachedRateEntry {
  base: string;
  target: string;
  rate: number;
  apiDate: string;
  fetchedAt: string; // ISO timestamp
  source: RateSource;
}

const SETTINGS_KEY = 'travel_calc_settings_v1';
const RATES_KEY = 'travel_calc_rates_v1';

export const DEFAULT_SETTINGS: AppSettings = {
  homeCurrency: 'JPY',
  travelCurrency: 'USD',
  direction: 'travel_to_home',
  feeEnabled: true,
  feeRate: 2.2,
  locale: 'ja',
  memoryValue: 0,
};

export function loadSettings(): AppSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      homeCurrency:
        typeof parsed.homeCurrency === 'string' && parsed.homeCurrency
          ? parsed.homeCurrency
          : DEFAULT_SETTINGS.homeCurrency,
      travelCurrency:
        typeof parsed.travelCurrency === 'string' && parsed.travelCurrency
          ? parsed.travelCurrency
          : DEFAULT_SETTINGS.travelCurrency,
      direction: parsed.direction === 'home_to_travel' ? 'home_to_travel' : 'travel_to_home',
      feeEnabled:
        typeof parsed.feeEnabled === 'boolean'
          ? parsed.feeEnabled
          : DEFAULT_SETTINGS.feeEnabled,
      feeRate:
        typeof parsed.feeRate === 'number' &&
        Number.isFinite(parsed.feeRate) &&
        parsed.feeRate >= 0 &&
        parsed.feeRate <= 50
          ? parsed.feeRate
          : DEFAULT_SETTINGS.feeRate,
      locale: parsed.locale === 'en' ? 'en' : 'ja',
      memoryValue:
        typeof parsed.memoryValue === 'number' && Number.isFinite(parsed.memoryValue)
          ? parsed.memoryValue
          : DEFAULT_SETTINGS.memoryValue,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: AppSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function getRatePairKey(base: string, target: string): string {
  return `${base}_${target}`;
}

function loadRatesCacheMap(): Record<string, CachedRateEntry> {
  try {
    const raw = localStorage.getItem(RATES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, CachedRateEntry>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getCachedRate(base: string, target: string): CachedRateEntry | null {
  const map = loadRatesCacheMap();
  const direct = map[getRatePairKey(base, target)];
  if (direct && typeof direct.rate === 'number' && Number.isFinite(direct.rate) && direct.rate > 0) {
    return direct;
  }
  const inverse = map[getRatePairKey(target, base)];
  if (inverse && typeof inverse.rate === 'number' && Number.isFinite(inverse.rate) && inverse.rate > 0) {
    return {
      base,
      target,
      rate: 1 / inverse.rate,
      apiDate: inverse.apiDate,
      fetchedAt: inverse.fetchedAt,
      source: inverse.source,
    };
  }
  return null;
}

export function saveCachedRate(entry: CachedRateEntry): void {
  try {
    const map = loadRatesCacheMap();
    map[getRatePairKey(entry.base, entry.target)] = entry;
    // Also cache inverse pair so direction toggling is instantaneous even offline
    if (entry.rate > 0) {
      map[getRatePairKey(entry.target, entry.base)] = {
        base: entry.target,
        target: entry.base,
        rate: 1 / entry.rate,
        apiDate: entry.apiDate,
        fetchedAt: entry.fetchedAt,
        source: entry.source,
      };
    }
    localStorage.setItem(RATES_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage errors
  }
}
