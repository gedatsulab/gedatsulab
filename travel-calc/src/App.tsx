import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  CreditCard,
  Delete,
  RefreshCw,
  WifiOff,
} from 'lucide-react';
import {
  OTHER_CURRENCIES,
  PINNED_CURRENCIES,
  formatCurrencyLabel,
  getCurrencyInfo,
} from './data/currencies';
import { MESSAGES, type Locale } from './i18n';
import {
  fetchExchangeRate,
  formatFetchedTimestamp,
  formatUnitRate,
  getInitialRateState,
  type RateFetchResult,
} from './utils/exchangeApi';
import {
  evaluateExpression,
  formatCurrencyAmount,
  formatDisplayExpression,
  formatPlainNumber,
  isOperatorChar,
  roundFloatDrift,
} from './utils/parser';
import { loadSettings, saveSettings, type AppSettings } from './utils/storage';

const OPERATORS = ['+', '−', '×', '÷'] as const;

export function App() {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [expression, setExpression] = useState<string>('0');
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);

  const locale = settings.locale;
  const t = MESSAGES[locale];

  const inputCurrency =
    settings.direction === 'travel_to_home'
      ? settings.travelCurrency
      : settings.homeCurrency;
  const outputCurrency =
    settings.direction === 'travel_to_home'
      ? settings.homeCurrency
      : settings.travelCurrency;

  const [rateState, setRateState] = useState<RateFetchResult>(() =>
    getInitialRateState(inputCurrency, outputCurrency),
  );
  const [isFetching, setIsFetching] = useState<boolean>(false);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );
  const [feeInputText, setFeeInputText] = useState<string>(() =>
    String(loadSettings().feeRate),
  );

  const exprScrollRef = useRef<HTMLDivElement>(null);

  // Persist user settings (currencies, direction, fee, locale, memory)
  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  // Track online / offline state
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load cached rate immediately and fetch fresh rate from Frankfurter API
  const refreshRate = useCallback(
    async (base: string, target: string, signal?: AbortSignal) => {
      setRateState(getInitialRateState(base, target));
      setIsFetching(true);
      try {
        const result = await fetchExchangeRate(base, target, signal);
        setRateState(result);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
      } finally {
        if (!signal?.aborted) {
          setIsFetching(false);
        }
      }
    },
    [],
  );

  useEffect(() => {
    const controller = new AbortController();
    void refreshRate(inputCurrency, outputCurrency, controller.signal);
    return () => controller.abort();
  }, [inputCurrency, outputCurrency, isOnline, refreshRate]);

  // Keep expression scroll pinned to the right edge as the user types
  useEffect(() => {
    const el = exprScrollRef.current;
    if (el) {
      el.scrollLeft = el.scrollWidth;
    }
  }, [expression]);

  // Evaluate arithmetic expression using custom parser (no eval)
  const evalResult = useMemo(() => evaluateExpression(expression), [expression]);

  const inputInfo = useMemo(() => getCurrencyInfo(inputCurrency), [inputCurrency]);
  const outputInfo = useMemo(() => getCurrencyInfo(outputCurrency), [outputCurrency]);

  // Compute converted amount & credit card overseas transaction fee breakdown
  const conversion = useMemo(() => {
    if (evalResult.value === null) {
      return { base: null, final: null, feeAmount: null };
    }
    const rawConverted = evalResult.value * rateState.rate;
    const feeMultiplier =
      settings.feeEnabled && settings.feeRate > 0 ? 1 + settings.feeRate / 100 : 1;

    if (feeMultiplier === 1) {
      return { base: rawConverted, final: rawConverted, feeAmount: 0 };
    }

    if (settings.direction === 'travel_to_home') {
      const final = rawConverted * feeMultiplier;
      return {
        base: rawConverted,
        final,
        feeAmount: final - rawConverted,
      };
    } else {
      const final = rawConverted / feeMultiplier;
      return {
        base: rawConverted,
        final,
        feeAmount: rawConverted - final,
      };
    }
  }, [evalResult.value, rateState.rate, settings.feeEnabled, settings.feeRate, settings.direction]);

  // Keypad handlers
  const handleDigit = useCallback(
    (digit: string) => {
      setExpression((prev) => {
        if (justEvaluated) {
          setJustEvaluated(false);
          return digit;
        }
        if (prev.endsWith('%')) {
          if (prev.length >= 35) return prev;
          return prev + '×' + digit;
        }
        const segments = prev.split(/[+\-−×÷*/]/);
        const currentSeg = segments[segments.length - 1] ?? '';
        if (currentSeg === '0') {
          return prev.slice(0, -1) + digit;
        }
        if (prev.length >= 36) return prev;
        return prev + digit;
      });
    },
    [justEvaluated],
  );

  const handleDot = useCallback(() => {
    setExpression((prev) => {
      if (justEvaluated) {
        setJustEvaluated(false);
        return '0.';
      }
      if (prev.endsWith('%')) {
        return prev + '×0.';
      }
      const lastChar = prev[prev.length - 1];
      if (!lastChar || isOperatorChar(lastChar)) {
        return prev + '0.';
      }
      const segments = prev.split(/[+\-−×÷*/]/);
      const currentSeg = segments[segments.length - 1] ?? '';
      if (currentSeg.includes('.')) {
        return prev;
      }
      return prev + '.';
    });
  }, [justEvaluated]);

  const handlePercent = useCallback(() => {
    setJustEvaluated(false);
    setExpression((prev) => {
      if (!prev) return '0%';
      const lastChar = prev[prev.length - 1];
      if (isOperatorChar(lastChar) || lastChar === '%') {
        return prev;
      }
      if (lastChar === '.') {
        return prev + '0%';
      }
      if (prev.length >= 36) return prev;
      return prev + '%';
    });
  }, []);

  const handleOperator = useCallback((op: (typeof OPERATORS)[number]) => {
    setJustEvaluated(false);
    setExpression((prev) => {
      if (!prev) return '0' + op;
      const lastChar = prev[prev.length - 1];
      if (isOperatorChar(lastChar)) {
        return prev.slice(0, -1) + op;
      }
      if (lastChar === '.') {
        return prev + '0' + op;
      }
      if (prev.length >= 36) return prev;
      return prev + op;
    });
  }, []);

  const handleClear = useCallback(() => {
    setExpression('0');
    setJustEvaluated(false);
  }, []);

  const handleBackspace = useCallback(() => {
    setJustEvaluated(false);
    setExpression((prev) => {
      if (prev.length <= 1) return '0';
      const next = prev.slice(0, -1);
      return next === '' || next === '−' || next === '-' ? '0' : next;
    });
  }, []);

  const handleEquals = useCallback(() => {
    const res = evaluateExpression(expression);
    if (res.value !== null) {
      setExpression(formatPlainNumber(res.value));
      setJustEvaluated(true);
    }
  }, [expression]);

  // Memory handlers (MC, MR, M−, M+)
  const handleMemoryClear = useCallback(() => {
    setSettings((prev) => ({ ...prev, memoryValue: 0 }));
  }, []);

  const handleMemoryRecall = useCallback(() => {
    const memStr = formatPlainNumber(settings.memoryValue);
    setJustEvaluated(false);
    setExpression((prev) => {
      if (justEvaluated || prev === '0') {
        return memStr;
      }
      const lastChar = prev[prev.length - 1];
      if (!lastChar || isOperatorChar(lastChar)) {
        return prev + memStr;
      }
      if (lastChar === '%') {
        return prev + '×' + memStr;
      }
      const match = prev.match(/^(.*[+\-−×÷*/])([^+\-−×÷*/]*)$/);
      if (match) {
        return match[1] + memStr;
      }
      return memStr;
    });
  }, [settings.memoryValue, justEvaluated]);

  const handleMemoryAdd = useCallback(() => {
    const res = evaluateExpression(expression);
    if (res.value !== null) {
      setSettings((prev) => ({
        ...prev,
        memoryValue: roundFloatDrift(prev.memoryValue + res.value!),
      }));
      setJustEvaluated(true);
    }
  }, [expression]);

  const handleMemorySubtract = useCallback(() => {
    const res = evaluateExpression(expression);
    if (res.value !== null) {
      setSettings((prev) => ({
        ...prev,
        memoryValue: roundFloatDrift(prev.memoryValue - res.value!),
      }));
      setJustEvaluated(true);
    }
  }, [expression]);

  const handleToggleDirection = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      direction:
        prev.direction === 'travel_to_home' ? 'home_to_travel' : 'travel_to_home',
    }));
  }, []);

  const handleSetLocale = useCallback((nextLocale: Locale) => {
    setSettings((prev) => ({ ...prev, locale: nextLocale }));
  }, []);

  // Desktop keyboard support (ignored when typing inside select/input)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key >= '0' && e.key <= '9') {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === '.') {
        e.preventDefault();
        handleDot();
      } else if (e.key === '%') {
        e.preventDefault();
        handlePercent();
      } else if (e.key === '+') {
        e.preventDefault();
        handleOperator('+');
      } else if (e.key === '-') {
        e.preventDefault();
        handleOperator('−');
      } else if (e.key === '*') {
        e.preventDefault();
        handleOperator('×');
      } else if (e.key === '/') {
        e.preventDefault();
        handleOperator('÷');
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape' || e.key.toLowerCase() === 'c') {
        e.preventDefault();
        handleClear();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleDigit,
    handleDot,
    handlePercent,
    handleOperator,
    handleEquals,
    handleBackspace,
    handleClear,
  ]);

  const handleFeeRateChange = (raw: string) => {
    setFeeInputText(raw);
    const num = Number(raw);
    if (raw !== '' && Number.isFinite(num) && num >= 0 && num <= 50) {
      setSettings((prev) => ({ ...prev, feeRate: Math.round(num * 100) / 100 }));
    }
  };

  const handleFeeRateBlur = () => {
    const num = Number(feeInputText);
    if (feeInputText === '' || !Number.isFinite(num) || num < 0 || num > 50) {
      setFeeInputText(String(settings.feeRate));
    } else {
      const clamped = Math.round(num * 100) / 100;
      setFeeInputText(String(clamped));
      setSettings((prev) => ({ ...prev, feeRate: clamped }));
    }
  };

  const stepFeeRate = (delta: number) => {
    setSettings((prev) => {
      const next = Math.max(0, Math.min(50, Math.round((prev.feeRate + delta) * 10) / 10));
      setFeeInputText(String(next));
      return { ...prev, feeRate: next };
    });
  };

  const isTravelToHome = settings.direction === 'travel_to_home';
  const hasMemory = settings.memoryValue !== 0;

  const evalErrorText =
    evalResult.errorCode === 'DIV_BY_ZERO'
      ? t.errDivByZero
      : evalResult.errorCode === 'INVALID_FORMAT'
        ? t.errInvalidFormat
        : null;

  return (
    <div className="h-dvh w-full overflow-hidden bg-slate-950 text-slate-100 flex items-center justify-center sm:p-3">
      <main className="w-full max-w-[420px] h-dvh sm:h-[min(100%,840px)] bg-slate-900 sm:rounded-3xl sm:border sm:border-slate-800 sm:shadow-2xl flex flex-col overflow-hidden px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-[max(0.5rem,env(safe-area-inset-bottom))] gap-1.5">
        {/* TOP HEADER: App Name, Memory Pill, JA/EN Switch */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-0.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <img
              src={`${import.meta.env.BASE_URL}icon.svg`}
              alt=""
              className="w-5 h-5 rounded-md shrink-0"
            />
            <h1 className="text-xs font-extrabold tracking-tight text-slate-100 truncate">
              {t.appTitle}
            </h1>
            {hasMemory && (
              <span className="px-1.5 py-0.5 rounded bg-indigo-500/20 border border-indigo-400/30 text-indigo-300 text-[10px] font-mono font-bold truncate max-w-[120px]">
                M: {formatCurrencyAmount(settings.memoryValue, 4)}
              </span>
            )}
          </div>

          <div
            role="group"
            aria-label="Language"
            className="inline-flex rounded-lg bg-slate-800 border border-slate-700 p-0.5 text-[10px] font-bold shrink-0"
          >
            <button
              type="button"
              onClick={() => handleSetLocale('ja')}
              className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                locale === 'ja'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              日本語
            </button>
            <button
              type="button"
              onClick={() => handleSetLocale('en')}
              className={`px-2 py-0.5 rounded-md transition cursor-pointer ${
                locale === 'en'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* TOP SECTION: Currency Selectors, Direction Toggle, Rate Bar, CC Fee Toggle */}
        <header className="shrink-0 flex flex-col gap-1.5">
          {/* Currency Dropdowns + Direction Switch */}
          <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-1.5">
            {/* Home Currency */}
            <div className="min-w-0">
              <div className="flex items-center justify-between mb-0.5 px-0.5">
                <label
                  htmlFor="home-currency-select"
                  className="text-[11px] font-semibold text-slate-400"
                >
                  {t.homeCurrency}
                </label>
                <span
                  className={`text-[10px] font-bold px-1.5 rounded ${
                    !isTravelToHome
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {!isTravelToHome ? t.badgeInput : t.badgeOutput}
                </span>
              </div>
              <select
                id="home-currency-select"
                value={settings.homeCurrency}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, homeCurrency: e.target.value }))
                }
                className="w-full h-8 rounded-xl bg-slate-800 border border-slate-700 px-2 text-xs font-semibold text-slate-100 focus:outline-none focus:border-emerald-400 truncate cursor-pointer"
              >
                <optgroup label={t.popularCurrencies} className="bg-slate-900 text-slate-400">
                  {PINNED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-slate-900 text-slate-100">
                      {formatCurrencyLabel(c, locale)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t.otherCurrencies} className="bg-slate-900 text-slate-400">
                  {OTHER_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-slate-900 text-slate-100">
                      {formatCurrencyLabel(c, locale)}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>

            {/* Direction Toggle Button */}
            <button
              type="button"
              onClick={handleToggleDirection}
              title={t.toggleDirectionAria}
              aria-label={t.toggleDirectionAria}
              className="h-8 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 active:scale-95 border border-slate-700 text-cyan-300 flex flex-col items-center justify-center transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span className="text-[9px] leading-none font-bold text-slate-400 mt-0.5">
                {isTravelToHome ? t.dirToHome : t.dirToTravel}
              </span>
            </button>

            {/* Travel Currency */}
            <div className="min-w-0">
              <div className="flex items-center justify-between mb-0.5 px-0.5">
                <label
                  htmlFor="travel-currency-select"
                  className="text-[11px] font-semibold text-slate-400"
                >
                  {t.travelCurrency}
                </label>
                <span
                  className={`text-[10px] font-bold px-1.5 rounded ${
                    isTravelToHome
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'bg-emerald-500/20 text-emerald-300'
                  }`}
                >
                  {isTravelToHome ? t.badgeInput : t.badgeOutput}
                </span>
              </div>
              <select
                id="travel-currency-select"
                value={settings.travelCurrency}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, travelCurrency: e.target.value }))
                }
                className="w-full h-8 rounded-xl bg-slate-800 border border-slate-700 px-2 text-xs font-semibold text-slate-100 focus:outline-none focus:border-cyan-400 truncate cursor-pointer"
              >
                <optgroup label={t.popularCurrencies} className="bg-slate-900 text-slate-400">
                  {PINNED_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-slate-900 text-slate-100">
                      {formatCurrencyLabel(c, locale)}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t.otherCurrencies} className="bg-slate-900 text-slate-400">
                  {OTHER_CURRENCIES.map((c) => (
                    <option key={c.code} value={c.code} className="bg-slate-900 text-slate-100">
                      {formatCurrencyLabel(c, locale)}
                    </option>
                  ))}
                </optgroup>
              </select>
            </div>
          </div>

          {/* Exchange Rate & Cache Timestamp Bar */}
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/70 border border-slate-800 px-2.5 py-1 text-[11px]">
            <div className="font-mono font-semibold text-slate-200 truncate">
              1 {inputCurrency} = {formatUnitRate(rateState.rate)} {outputCurrency}
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {(!isOnline || rateState.fromCache) && (
                <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 font-semibold text-[10px]">
                  {!isOnline && <WifiOff className="w-2.5 h-2.5" />}
                  {rateState.source === 'static' ? t.statusRef : t.statusCached}
                </span>
              )}
              {isOnline && !rateState.fromCache && (
                <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 font-semibold text-[10px]">
                  {t.statusLive}
                </span>
              )}
              <span className="text-slate-400 tabular-nums text-[10px]">
                {formatFetchedTimestamp(rateState.fetchedAt, locale)}
              </span>
              <button
                type="button"
                onClick={() => void refreshRate(inputCurrency, outputCurrency)}
                disabled={isFetching}
                title={t.refreshRateAria}
                aria-label={t.refreshRateAria}
                className="p-1 rounded-lg hover:bg-slate-700 active:scale-95 text-slate-300 disabled:opacity-50 transition cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? 'animate-spin text-cyan-400' : ''}`} />
              </button>
            </div>
          </div>

          {/* Credit Card Overseas Transaction Fee Toggle & Rate Editor */}
          <div className="flex items-center justify-between gap-2 rounded-xl bg-slate-800/70 border border-slate-800 px-2.5 py-1">
            <button
              type="button"
              onClick={() =>
                setSettings((prev) => ({ ...prev, feeEnabled: !prev.feeEnabled }))
              }
              aria-pressed={settings.feeEnabled}
              className="flex items-center gap-2 min-w-0 cursor-pointer group"
            >
              <span
                className={`w-8 h-4.5 rounded-full p-0.5 transition-colors flex items-center shrink-0 ${
                  settings.feeEnabled ? 'bg-emerald-500 justify-end' : 'bg-slate-700 justify-start'
                }`}
              >
                <span className="w-3.5 h-3.5 rounded-full bg-white shadow" />
              </span>
              <CreditCard
                className={`w-3.5 h-3.5 shrink-0 ${
                  settings.feeEnabled ? 'text-emerald-400' : 'text-slate-500'
                }`}
              />
              <span className="text-[11px] font-semibold text-slate-200 truncate">
                {t.cardFxFee}
              </span>
            </button>

            <div
              className={`flex items-center gap-1 shrink-0 transition-opacity ${
                settings.feeEnabled ? 'opacity-100' : 'opacity-45'
              }`}
            >
              <button
                type="button"
                onClick={() => stepFeeRate(-0.1)}
                aria-label={t.feeDecreaseAria}
                className="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 active:scale-95 text-slate-200 text-xs font-bold flex items-center justify-center cursor-pointer"
              >
                −
              </button>
              <div className="flex items-center bg-slate-900 border border-slate-700 rounded-lg px-1.5 h-6">
                <span className="text-[11px] text-slate-400 mr-0.5">+</span>
                <input
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  max="50"
                  value={feeInputText}
                  onChange={(e) => handleFeeRateChange(e.target.value)}
                  onBlur={handleFeeRateBlur}
                  aria-label={t.feeRateAria}
                  className="w-10 bg-transparent text-right text-xs font-mono font-bold text-slate-100 focus:outline-none select-text"
                />
                <span className="text-[11px] text-slate-400 ml-0.5">%</span>
              </div>
              <button
                type="button"
                onClick={() => stepFeeRate(0.1)}
                aria-label={t.feeIncreaseAria}
                className="w-6 h-6 rounded-lg bg-slate-700 hover:bg-slate-600 active:scale-95 text-slate-200 text-xs font-bold flex items-center justify-center cursor-pointer"
              >
                +
              </button>
            </div>
          </div>
        </header>

        {/* MIDDLE SECTION: Input Formula Box & Live Converted Result Box */}
        <section className="shrink-0 flex flex-col gap-1.5">
          {/* Expression Input Display */}
          <div className="rounded-2xl bg-slate-950/80 border border-slate-800 px-3 py-1.5 flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-cyan-300 truncate">
                {isTravelToHome ? t.travelCurrency : t.homeCurrency} ·{' '}
                {formatCurrencyLabel(inputInfo, locale)}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-cyan-500/15 text-cyan-300 shrink-0">
                {t.formulaInput}
              </span>
            </div>
            <div
              ref={exprScrollRef}
              className="w-full overflow-x-auto whitespace-nowrap text-right text-2xl font-mono font-bold tracking-tight text-slate-100 leading-tight"
            >
              {formatDisplayExpression(expression)}
            </div>
            <div className="h-4 flex items-center justify-end text-xs font-mono text-slate-400">
              {evalErrorText ? (
                <span className="text-rose-400 font-sans font-semibold">{evalErrorText}</span>
              ) : evalResult.hasOperator && evalResult.value !== null ? (
                <span>
                  = {inputInfo.symbol}
                  {formatCurrencyAmount(evalResult.value, inputInfo.decimals)}
                </span>
              ) : (
                <span className="text-slate-600 text-[10px] font-sans">{t.supportedOpsHint}</span>
              )}
            </div>
          </div>

          {/* Live Auto-Updated Conversion Result Display */}
          <div className="rounded-2xl bg-gradient-to-br from-emerald-950/60 to-slate-950/90 border border-emerald-500/30 px-3 py-1.5 flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-emerald-300 truncate">
                {isTravelToHome ? t.homeCurrency : t.travelCurrency} ·{' '}
                {formatCurrencyLabel(outputInfo, locale)}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 shrink-0">
                {t.convertedResult}
              </span>
            </div>
            <div className="w-full overflow-x-auto whitespace-nowrap text-right text-[28px] sm:text-[32px] font-mono font-extrabold tracking-tight text-emerald-300 leading-tight tabular-nums">
              {conversion.final !== null
                ? `${outputInfo.symbol}${formatCurrencyAmount(conversion.final, outputInfo.decimals)}`
                : '—'}
            </div>
            <div className="h-4 flex items-center justify-end text-[11px] text-slate-400 truncate">
              {conversion.base !== null && conversion.feeAmount !== null ? (
                settings.feeEnabled && settings.feeRate > 0 ? (
                  isTravelToHome ? (
                    <span>
                      {t.feeBreakdownToHome(
                        `${outputInfo.symbol}${formatCurrencyAmount(conversion.base, outputInfo.decimals)}`,
                        settings.feeRate,
                        `${outputInfo.symbol}${formatCurrencyAmount(conversion.feeAmount, outputInfo.decimals)}`,
                      )}
                    </span>
                  ) : (
                    <span>
                      {t.feeBreakdownToTravel(
                        settings.feeRate,
                        `${outputInfo.symbol}${formatCurrencyAmount(conversion.base, outputInfo.decimals)}`,
                      )}
                    </span>
                  )
                ) : (
                  <span>{t.noFeeLabel}</span>
                )
              ) : (
                <span>{t.checkFormula}</span>
              )}
            </div>
          </div>
        </section>

        {/* MEMORY ROW: MC, MR, M−, M+ */}
        <section
          aria-label="Memory"
          className="shrink-0 grid grid-cols-4 gap-1.5"
        >
          <button
            type="button"
            onClick={handleMemoryClear}
            title={t.memoryClearTitle}
            className={`h-7 sm:h-8 rounded-xl border text-xs font-bold flex items-center justify-center transition cursor-pointer active:scale-[0.97] ${
              hasMemory
                ? 'bg-indigo-500/20 hover:bg-indigo-500/30 border-indigo-400/30 text-indigo-200'
                : 'bg-slate-800/60 hover:bg-slate-800 border-slate-800 text-slate-400'
            }`}
          >
            MC
          </button>
          <button
            type="button"
            onClick={handleMemoryRecall}
            title={t.memoryRecallTitle}
            className={`h-7 sm:h-8 rounded-xl border text-xs font-bold flex items-center justify-center transition cursor-pointer active:scale-[0.97] ${
              hasMemory
                ? 'bg-indigo-500/20 hover:bg-indigo-500/30 border-indigo-400/30 text-indigo-200'
                : 'bg-slate-800/60 hover:bg-slate-800 border-slate-800 text-slate-400'
            }`}
          >
            MR
          </button>
          <button
            type="button"
            onClick={handleMemorySubtract}
            title={t.memorySubTitle}
            className="h-7 sm:h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 active:scale-[0.97] border border-slate-700/70 text-indigo-300 text-xs font-bold flex items-center justify-center transition cursor-pointer"
          >
            M−
          </button>
          <button
            type="button"
            onClick={handleMemoryAdd}
            title={t.memoryAddTitle}
            className="h-7 sm:h-8 rounded-xl bg-slate-800/80 hover:bg-slate-700 active:scale-[0.97] border border-slate-700/70 text-indigo-300 text-xs font-bold flex items-center justify-center transition cursor-pointer"
          >
            M+
          </button>
        </section>

        {/* BOTTOM SECTION: 4x5 Calculator Keypad with % */}
        <section
          aria-label={t.keypadAria}
          className="flex-1 min-h-0 grid grid-cols-4 grid-rows-5 gap-1.5"
        >
          {/* Row 1: C, ⌫, %, ÷ */}
          <button
            type="button"
            onClick={handleClear}
            className="rounded-2xl bg-rose-500/20 hover:bg-rose-500/30 active:scale-[0.97] border border-rose-500/30 text-rose-300 text-lg font-bold flex items-center justify-center transition cursor-pointer"
          >
            C
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            aria-label={t.backspaceAria}
            className="rounded-2xl bg-slate-800 hover:bg-slate-700 active:scale-[0.97] border border-slate-700/80 text-slate-200 flex items-center justify-center transition cursor-pointer"
          >
            <Delete className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={handlePercent}
            className="rounded-2xl bg-cyan-500/15 hover:bg-cyan-500/25 active:scale-[0.97] border border-cyan-500/30 text-cyan-300 text-xl font-bold flex items-center justify-center transition cursor-pointer"
          >
            %
          </button>
          <button
            type="button"
            onClick={() => handleOperator('÷')}
            className="rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-[0.97] border border-amber-500/30 text-amber-300 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
          >
            ÷
          </button>

          {/* Row 2: 7, 8, 9, × */}
          {(['7', '8', '9'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="rounded-2xl bg-slate-800/90 hover:bg-slate-700 active:scale-[0.97] border border-slate-700/60 text-slate-100 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('×')}
            className="rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-[0.97] border border-amber-500/30 text-amber-300 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
          >
            ×
          </button>

          {/* Row 3: 4, 5, 6, − */}
          {(['4', '5', '6'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="rounded-2xl bg-slate-800/90 hover:bg-slate-700 active:scale-[0.97] border border-slate-700/60 text-slate-100 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('−')}
            className="rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-[0.97] border border-amber-500/30 text-amber-300 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
          >
            −
          </button>

          {/* Row 4: 1, 2, 3, + */}
          {(['1', '2', '3'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="rounded-2xl bg-slate-800/90 hover:bg-slate-700 active:scale-[0.97] border border-slate-700/60 text-slate-100 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
            >
              {d}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleOperator('+')}
            className="rounded-2xl bg-amber-500/20 hover:bg-amber-500/30 active:scale-[0.97] border border-amber-500/30 text-amber-300 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
          >
            +
          </button>

          {/* Row 5: 0 (2 cols), ., = */}
          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="col-span-2 rounded-2xl bg-slate-800/90 hover:bg-slate-700 active:scale-[0.97] border border-slate-700/60 text-slate-100 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
          >
            0
          </button>
          <button
            type="button"
            onClick={handleDot}
            className="rounded-2xl bg-slate-800/90 hover:bg-slate-700 active:scale-[0.97] border border-slate-700/60 text-slate-100 text-2xl font-semibold flex items-center justify-center transition cursor-pointer"
          >
            .
          </button>
          <button
            type="button"
            onClick={handleEquals}
            className="rounded-2xl bg-emerald-500 hover:bg-emerald-400 active:scale-[0.97] text-slate-950 text-2xl font-extrabold flex items-center justify-center shadow-lg shadow-emerald-500/20 transition cursor-pointer"
          >
            =
          </button>
        </section>

        {/* FOOTER */}
        <footer className="shrink-0 text-center text-[10px] text-slate-500 leading-none py-0.5">
          Copyright 2026 Gedatsu Lab
        </footer>
      </main>
    </div>
  );
}

export default App;
