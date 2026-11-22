export type Locale = 'ja' | 'en';

export interface Messages {
  appTitle: string;
  homeCurrency: string;
  travelCurrency: string;
  popularCurrencies: string;
  otherCurrencies: string;
  badgeInput: string;
  badgeOutput: string;
  dirToHome: string;
  dirToTravel: string;
  toggleDirectionAria: string;
  statusLive: string;
  statusCached: string;
  statusRef: string;
  offlineUnfetched: string;
  refreshRateAria: string;
  cardFxFee: string;
  feeRateAria: string;
  feeDecreaseAria: string;
  feeIncreaseAria: string;
  formulaInput: string;
  convertedResult: string;
  supportedOpsHint: string;
  feeBreakdownToHome: (base: string, feeRate: number, fee: string) => string;
  feeBreakdownToTravel: (feeRate: number, base: string) => string;
  noFeeLabel: string;
  checkFormula: string;
  errDivByZero: string;
  errInvalidFormat: string;
  keypadAria: string;
  backspaceAria: string;
  memoryClearTitle: string;
  memoryRecallTitle: string;
  memorySubTitle: string;
  memoryAddTitle: string;
}

export const MESSAGES: Record<Locale, Messages> = {
  ja: {
    appTitle: 'Travel Calc',
    homeCurrency: '母国通貨',
    travelCurrency: '旅行先通貨',
    popularCurrencies: '主要通貨',
    otherCurrencies: 'その他通貨',
    badgeInput: '入力',
    badgeOutput: '換算',
    dirToHome: '←入力',
    dirToTravel: '入力→',
    toggleDirectionAria: '入力方向切替',
    statusLive: '最新',
    statusCached: 'キャッシュ',
    statusRef: '参考値',
    offlineUnfetched: '未取得（参考レート）',
    refreshRateAria: 'レートを再取得',
    cardFxFee: 'クレカ海外事務手数料',
    feeRateAria: '海外事務手数料率（%）',
    feeDecreaseAria: '手数料率を0.1%下げる',
    feeIncreaseAria: '手数料率を0.1%上げる',
    formulaInput: '計算式入力',
    convertedResult: '換算結果',
    supportedOpsHint: '四則演算 (+ − × ÷ %) に対応',
    feeBreakdownToHome: (base, feeRate, fee) =>
      `元値 ${base} + 手数料(${feeRate}%) ${fee}`,
    feeBreakdownToTravel: (feeRate, base) =>
      `手数料(${feeRate}%)考慮（手数料なし ${base}）`,
    noFeeLabel: '手数料なし',
    checkFormula: '式を確認してください',
    errDivByZero: '0で割ることはできません',
    errInvalidFormat: '式の形式が不正です',
    keypadAria: '電卓キーパッド',
    backspaceAria: '1文字削除',
    memoryClearTitle: 'メモリ消去 (MC)',
    memoryRecallTitle: 'メモリ呼出 (MR)',
    memorySubTitle: 'メモリ減算 (M−)',
    memoryAddTitle: 'メモリ加算 (M+)',
  },
  en: {
    appTitle: 'Travel Calc',
    homeCurrency: 'Home',
    travelCurrency: 'Travel',
    popularCurrencies: 'Popular Currencies',
    otherCurrencies: 'Other Currencies',
    badgeInput: 'IN',
    badgeOutput: 'OUT',
    dirToHome: '←IN',
    dirToTravel: 'IN→',
    toggleDirectionAria: 'Switch input direction',
    statusLive: 'Live',
    statusCached: 'Cached',
    statusRef: 'Ref',
    offlineUnfetched: 'Offline reference',
    refreshRateAria: 'Refresh rate',
    cardFxFee: 'Card FX Fee',
    feeRateAria: 'Foreign transaction fee (%)',
    feeDecreaseAria: 'Decrease fee by 0.1%',
    feeIncreaseAria: 'Increase fee by 0.1%',
    formulaInput: 'Formula',
    convertedResult: 'Converted',
    supportedOpsHint: 'Supports + − × ÷ %',
    feeBreakdownToHome: (base, feeRate, fee) =>
      `Base ${base} + Fee(${feeRate}%) ${fee}`,
    feeBreakdownToTravel: (feeRate, base) =>
      `Incl. ${feeRate}% fee (Base ${base})`,
    noFeeLabel: 'No FX fee',
    checkFormula: 'Check expression',
    errDivByZero: 'Cannot divide by zero',
    errInvalidFormat: 'Invalid expression',
    keypadAria: 'Calculator keypad',
    backspaceAria: 'Backspace',
    memoryClearTitle: 'Memory Clear (MC)',
    memoryRecallTitle: 'Memory Recall (MR)',
    memorySubTitle: 'Memory Subtract (M−)',
    memoryAddTitle: 'Memory Add (M+)',
  },
};
