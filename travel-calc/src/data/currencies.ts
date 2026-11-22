import type { Locale } from '../i18n';

export interface CurrencyInfo {
  code: string;
  country: string;
  countryEn: string;
  label: string;
  symbol: string;
  decimals: number;
  pinned?: boolean;
}

export const PINNED_CURRENCIES: readonly CurrencyInfo[] = [
  { code: 'JPY', country: '日本', countryEn: 'Japan', label: '日本（JPY）', symbol: '¥', decimals: 0, pinned: true },
  { code: 'USD', country: 'アメリカ', countryEn: 'United States', label: 'アメリカ（USD）', symbol: '$', decimals: 2, pinned: true },
  { code: 'EUR', country: '欧州連合', countryEn: 'Eurozone', label: '欧州連合（EUR）', symbol: '€', decimals: 2, pinned: true },
  { code: 'KRW', country: '韓国', countryEn: 'South Korea', label: '韓国（KRW）', symbol: '₩', decimals: 0, pinned: true },
  { code: 'TWD', country: '台湾', countryEn: 'Taiwan', label: '台湾（TWD）', symbol: 'NT$', decimals: 0, pinned: true },
  { code: 'THB', country: 'タイ', countryEn: 'Thailand', label: 'タイ（THB）', symbol: '฿', decimals: 2, pinned: true },
  { code: 'GBP', country: 'イギリス', countryEn: 'United Kingdom', label: 'イギリス（GBP）', symbol: '£', decimals: 2, pinned: true },
  { code: 'AUD', country: 'オーストラリア', countryEn: 'Australia', label: 'オーストラリア（AUD）', symbol: 'A$', decimals: 2, pinned: true },
  { code: 'SGD', country: 'シンガポール', countryEn: 'Singapore', label: 'シンガポール（SGD）', symbol: 'S$', decimals: 2, pinned: true },
  { code: 'CAD', country: 'カナダ', countryEn: 'Canada', label: 'カナダ（CAD）', symbol: 'C$', decimals: 2, pinned: true },
];

export const OTHER_CURRENCIES: readonly CurrencyInfo[] = [
  { code: 'HKD', country: '香港', countryEn: 'Hong Kong', label: '香港（HKD）', symbol: 'HK$', decimals: 2 },
  { code: 'CNY', country: '中国', countryEn: 'China', label: '中国（CNY）', symbol: 'CN¥', decimals: 2 },
  { code: 'CHF', country: 'スイス', countryEn: 'Switzerland', label: 'スイス（CHF）', symbol: 'CHF ', decimals: 2 },
  { code: 'NZD', country: 'ニュージーランド', countryEn: 'New Zealand', label: 'ニュージーランド（NZD）', symbol: 'NZ$', decimals: 2 },
  { code: 'MYR', country: 'マレーシア', countryEn: 'Malaysia', label: 'マレーシア（MYR）', symbol: 'RM', decimals: 2 },
  { code: 'IDR', country: 'インドネシア', countryEn: 'Indonesia', label: 'インドネシア（IDR）', symbol: 'Rp', decimals: 0 },
  { code: 'PHP', country: 'フィリピン', countryEn: 'Philippines', label: 'フィリピン（PHP）', symbol: '₱', decimals: 2 },
  { code: 'INR', country: 'インド', countryEn: 'India', label: 'インド（INR）', symbol: '₹', decimals: 2 },
  { code: 'MXN', country: 'メキシコ', countryEn: 'Mexico', label: 'メキシコ（MXN）', symbol: 'Mex$', decimals: 2 },
  { code: 'BRL', country: 'ブラジル', countryEn: 'Brazil', label: 'ブラジル（BRL）', symbol: 'R$', decimals: 2 },
  { code: 'TRY', country: 'トルコ', countryEn: 'Turkey', label: 'トルコ（TRY）', symbol: '₺', decimals: 2 },
  { code: 'ZAR', country: '南アフリカ', countryEn: 'South Africa', label: '南アフリカ（ZAR）', symbol: 'R', decimals: 2 },
  { code: 'SEK', country: 'スウェーデン', countryEn: 'Sweden', label: 'スウェーデン（SEK）', symbol: 'kr', decimals: 2 },
  { code: 'NOK', country: 'ノルウェー', countryEn: 'Norway', label: 'ノルウェー（NOK）', symbol: 'kr', decimals: 2 },
  { code: 'DKK', country: 'デンマーク', countryEn: 'Denmark', label: 'デンマーク（DKK）', symbol: 'kr', decimals: 2 },
  { code: 'PLN', country: 'ポーランド', countryEn: 'Poland', label: 'ポーランド（PLN）', symbol: 'zł', decimals: 2 },
  { code: 'CZK', country: 'チェコ', countryEn: 'Czechia', label: 'チェコ（CZK）', symbol: 'Kč', decimals: 2 },
  { code: 'HUF', country: 'ハンガリー', countryEn: 'Hungary', label: 'ハンガリー（HUF）', symbol: 'Ft', decimals: 0 },
  { code: 'ILS', country: 'イスラエル', countryEn: 'Israel', label: 'イスラエル（ILS）', symbol: '₪', decimals: 2 },
  { code: 'ISK', country: 'アイスランド', countryEn: 'Iceland', label: 'アイスランド（ISK）', symbol: 'kr', decimals: 0 },
  { code: 'RON', country: 'ルーマニア', countryEn: 'Romania', label: 'ルーマニア（RON）', symbol: 'lei', decimals: 2 },
  { code: 'BGN', country: 'ブルガリア', countryEn: 'Bulgaria', label: 'ブルガリア（BGN）', symbol: 'лв', decimals: 2 },
];

export const ALL_CURRENCIES: readonly CurrencyInfo[] = [
  ...PINNED_CURRENCIES,
  ...OTHER_CURRENCIES,
];

const CURRENCY_MAP = new Map<string, CurrencyInfo>(
  ALL_CURRENCIES.map((c) => [c.code, c]),
);

export function getCurrencyInfo(code: string): CurrencyInfo {
  return (
    CURRENCY_MAP.get(code) ?? {
      code,
      country: code,
      countryEn: code,
      label: `${code}（${code}）`,
      symbol: `${code} `,
      decimals: 2,
    }
  );
}

export function formatCurrencyLabel(info: CurrencyInfo, locale: Locale): string {
  return locale === 'en'
    ? `${info.countryEn} (${info.code})`
    : `${info.country}（${info.code}）`;
}

/**
 * Offline baseline rates relative to 1 USD.
 * Used ONLY when completely offline with no cached pair in LocalStorage yet.
 */
export const STATIC_USD_RATES: Record<string, number> = {
  USD: 1,
  JPY: 154.5,
  EUR: 0.945,
  KRW: 1395,
  TWD: 32.5,
  THB: 34.8,
  GBP: 0.792,
  AUD: 1.54,
  SGD: 1.34,
  CAD: 1.4,
  HKD: 7.78,
  CNY: 7.24,
  CHF: 0.885,
  NZD: 1.69,
  MYR: 4.46,
  IDR: 15850,
  PHP: 58.8,
  INR: 84.4,
  MXN: 20.3,
  BRL: 5.79,
  TRY: 34.5,
  ZAR: 18.1,
  SEK: 10.95,
  NOK: 11.05,
  DKK: 7.05,
  PLN: 4.1,
  CZK: 23.9,
  HUF: 388,
  ILS: 3.74,
  ISK: 138.5,
  RON: 4.7,
  BGN: 1.85,
};
