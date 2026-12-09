'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Copy,
  Check,
  BookmarkPlus,
  Calculator,
  ListOrdered,
} from 'lucide-react';
import {
  convertUnitValue,
  formatUnitNumber,
  getConversionFormulaHint,
  getConversionSteps,
  UNIT_CATEGORIES,
} from '@/lib/unit-conversions';
import StepByStepPanel from './StepByStepPanel';

export interface UnitConverterState {
  categoryId: string;
  fromUnitId: string;
  toUnitId: string;
  inputValue: string;
}

interface UnitConverterProps {
  state: UnitConverterState;
  onChangeState: (next: UnitConverterState) => void;
  onLogConversion: (payload: {
    categoryId: string;
    categoryLabel: string;
    fromValue: string;
    fromUnitId: string;
    fromSymbol: string;
    toValue: string;
    toUnitId: string;
    toSymbol: string;
  }) => void;
  onSendToCalculator: (value: number) => void;
}

export default function UnitConverter({
  state,
  onChangeState,
  onLogConversion,
  onSendToCalculator,
}: UnitConverterProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loggedFeedback, setLoggedFeedback] = useState(false);
  const [showSteps, setShowSteps] = useState(true);

  const activeCategory = useMemo(
    () =>
      UNIT_CATEGORIES.find((c) => c.id === state.categoryId) ?? UNIT_CATEGORIES[0],
    [state.categoryId]
  );

  const fromUnit = useMemo(
    () =>
      activeCategory.units.find((u) => u.id === state.fromUnitId) ??
      activeCategory.units[0],
    [activeCategory, state.fromUnitId]
  );

  const toUnit = useMemo(
    () =>
      activeCategory.units.find((u) => u.id === state.toUnitId) ??
      activeCategory.units[1] ??
      activeCategory.units[0],
    [activeCategory, state.toUnitId]
  );

  const numericInput = useMemo(() => {
    const cleaned = state.inputValue.replace(/,/g, '').trim();
    if (!cleaned || cleaned === '-' || cleaned === '.') return NaN;
    return Number(cleaned);
  }, [state.inputValue]);

  const convertedValue = useMemo(() => {
    if (!Number.isFinite(numericInput)) return NaN;
    return convertUnitValue(
      numericInput,
      fromUnit.id,
      toUnit.id,
      activeCategory.id
    );
  }, [numericInput, fromUnit.id, toUnit.id, activeCategory.id]);

  const formattedOutput = useMemo(
    () => formatUnitNumber(convertedValue),
    [convertedValue]
  );

  const formulaHint = useMemo(
    () => getConversionFormulaHint(fromUnit.id, toUnit.id, activeCategory.id),
    [fromUnit.id, toUnit.id, activeCategory.id]
  );

  const conversionSteps = useMemo(() => {
    if (!Number.isFinite(numericInput)) return [];
    return getConversionSteps(
      numericInput,
      fromUnit.id,
      toUnit.id,
      activeCategory.id
    );
  }, [numericInput, fromUnit.id, toUnit.id, activeCategory.id]);

  const allComparisons = useMemo(() => {
    return activeCategory.units.map((u) => {
      const val = Number.isFinite(numericInput)
        ? convertUnitValue(numericInput, fromUnit.id, u.id, activeCategory.id)
        : NaN;
      return {
        unit: u,
        raw: val,
        formatted: formatUnitNumber(val),
      };
    });
  }, [activeCategory, numericInput, fromUnit.id]);

  const handleSelectCategory = (catId: string) => {
    const cat = UNIT_CATEGORIES.find((c) => c.id === catId);
    if (!cat) return;
    onChangeState({
      categoryId: cat.id,
      fromUnitId: cat.defaultFrom,
      toUnitId: cat.defaultTo,
      inputValue: state.inputValue || '1',
    });
  };

  const handleSwap = () => {
    onChangeState({
      ...state,
      fromUnitId: toUnit.id,
      toUnitId: fromUnit.id,
    });
  };

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      // ignore
    }
  };

  const handleLog = () => {
    if (!Number.isFinite(convertedValue)) return;
    onLogConversion({
      categoryId: activeCategory.id,
      categoryLabel: activeCategory.label,
      fromValue: state.inputValue.trim() || '0',
      fromUnitId: fromUnit.id,
      fromSymbol: fromUnit.symbol,
      toValue: formattedOutput,
      toUnitId: toUnit.id,
      toSymbol: toUnit.symbol,
    });
    setLoggedFeedback(true);
    setTimeout(() => setLoggedFeedback(false), 1600);
  };

  const quickPresets =
    activeCategory.id === 'temperature'
      ? ['0', '20', '37', '100']
      : ['1', '10', '100', '1000'];

  return (
    <section
      aria-label="Unit Converter"
      className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-5"
    >
      {/* Category Selector */}
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Measurement Category
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {UNIT_CATEGORIES.length} dimensions
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Unit conversion categories"
          className="flex sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0"
        >
          {UNIT_CATEGORIES.map((cat) => {
            const active = cat.id === activeCategory.id;
            return (
              <button
                key={cat.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={`px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-amber-600 border-amber-600 text-white dark:bg-amber-500 dark:border-amber-500 dark:text-slate-950'
                    : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Primary Bidirectional Conversion Panels */}
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-stretch gap-3">
        {/* From Panel */}
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="converter-from-unit"
              className="text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              From
            </label>
            <div className="flex items-center gap-1">
              {quickPresets.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() =>
                    onChangeState({ ...state, inputValue: preset })
                  }
                  className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 px-2 sm:px-1.5 py-0.5 text-xs sm:text-[11px] font-mono rounded text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors flex items-center justify-center"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-baseline gap-2">
            <input
              id="converter-from-value"
              type="text"
              inputMode="decimal"
              value={state.inputValue}
              onChange={(e) =>
                onChangeState({ ...state, inputValue: e.target.value })
              }
              placeholder="0"
              aria-label="Input value to convert"
              className="w-full bg-transparent font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
            />
            <span className="font-mono text-sm text-slate-500 dark:text-slate-400 shrink-0">
              {fromUnit.symbol}
            </span>
          </div>

          <select
            id="converter-from-unit"
            value={fromUnit.id}
            onChange={(e) =>
              onChangeState({ ...state, fromUnitId: e.target.value })
            }
            className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs font-medium bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {activeCategory.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.symbol})
              </option>
            ))}
          </select>
        </div>

        {/* Swap Trigger */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap units"
            aria-label="Swap source and target units"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center p-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-amber-500 hover:text-amber-600 dark:hover:text-amber-400 active:scale-95 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <ArrowLeftRight className="w-4 h-4 rotate-90 md:rotate-0 transition-transform" />
          </button>
        </div>

        {/* To Panel */}
        <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="converter-to-unit"
              className="text-xs font-medium text-slate-500 dark:text-slate-400"
            >
              To
            </label>
            <button
              type="button"
              data-ui-only="true"
              onClick={() => handleCopy('main', formattedOutput)}
              disabled={!Number.isFinite(convertedValue)}
              className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-2 sm:px-0 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 disabled:opacity-40 transition-colors"
            >
              {copiedKey === 'main' ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="flex items-baseline gap-2 min-w-0">
            <p className="w-full font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-amber-700 dark:text-amber-400 truncate">
              {formattedOutput}
            </p>
            <span className="font-mono text-sm text-slate-500 dark:text-slate-400 shrink-0">
              {toUnit.symbol}
            </span>
          </div>

          <select
            id="converter-to-unit"
            value={toUnit.id}
            onChange={(e) =>
              onChangeState({ ...state, toUnitId: e.target.value })
            }
            className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-xs font-medium bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500"
          >
            {activeCategory.units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name} ({u.symbol})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Formula & Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 pb-2 border-b border-slate-200 dark:border-slate-800">
        <p className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 min-w-0 break-words">
          {formulaHint}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-ui-only="true"
            onClick={() => setShowSteps((s) => !s)}
            aria-pressed={showSteps}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showSteps
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500/50 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Steps</span>
          </button>

          <button
            type="button"
            onClick={() =>
              Number.isFinite(convertedValue) &&
              onSendToCalculator(convertedValue)
            }
            disabled={!Number.isFinite(convertedValue)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            <Calculator className="w-3.5 h-3.5" />
            <span>Use in Calculator</span>
          </button>

          <button
            type="button"
            onClick={handleLog}
            disabled={!Number.isFinite(convertedValue)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            {loggedFeedback ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Logged to Tape</span>
              </>
            ) : (
              <>
                <BookmarkPlus className="w-3.5 h-3.5" />
                <span>Log to History</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Step-by-Step Dimensional Conversion */}
      {showSteps && conversionSteps.length > 0 && (
        <StepByStepPanel
          title="Step-by-Step Conversion"
          steps={conversionSteps}
        />
      )}

      {/* All Units Comparison Matrix */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            All {activeCategory.label} Equivalents
          </h3>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Click any row to set as target unit
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {allComparisons.map(({ unit, formatted }) => {
            const isTarget = unit.id === toUnit.id;
            return (
              <div
                key={unit.id}
                className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg border transition-colors ${
                  isTarget
                    ? 'border-amber-500/60 bg-amber-50/50 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0D1119] hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <button
                  type="button"
                  onClick={() =>
                    onChangeState({ ...state, toUnitId: unit.id })
                  }
                  className="min-w-0 flex-1 text-left py-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 rounded"
                >
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300 truncate">
                    {unit.name}
                  </p>
                  <p className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                    {formatted}{' '}
                    <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                      {unit.symbol}
                    </span>
                  </p>
                </button>

                <button
                  type="button"
                  data-ui-only="true"
                  onClick={() => handleCopy(unit.id, formatted)}
                  title={`Copy ${unit.name} value`}
                  aria-label={`Copy ${unit.name} value`}
                  className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0"
                >
                  {copiedKey === unit.id ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
