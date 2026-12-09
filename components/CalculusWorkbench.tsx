'use client';

import React, { useMemo, useState } from 'react';
import { Check, Copy, Infinity as InfinityIcon, Sigma, SquareFunction, TrendingUp } from 'lucide-react';
import {
  computeLimit,
  definiteIntegralNumeric,
  evalNumeric,
  indefiniteIntegral,
  nthSymbolicDerivative,
  parseSymbolic,
  renderSym,
  simplify,
  symbolicDerivative,
  taylorSeries,
  type LimitSide,
  type NumericRule,
  type SymStep,
} from '@/lib/symbolic-calculus';
import { formatForInput } from '@/lib/math-engine';
import type { AngleMode } from '@/lib/types';
import StepByStepPanel, { type SolutionStepItem } from './StepByStepPanel';

export type CalculusSubMode = 'derivative' | 'integral' | 'limit' | 'taylor';

interface CalculusWorkbenchProps {
  angleMode: AngleMode;
  onChangeAngleMode: (mode: AngleMode) => void;
}

const SUB_MODES: Array<{ id: CalculusSubMode; label: string; icon: React.ElementType }> = [
  { id: 'derivative', label: 'Derivatives', icon: TrendingUp },
  { id: 'integral', label: 'Integrals', icon: Sigma },
  { id: 'limit', label: 'Limits', icon: InfinityIcon },
  { id: 'taylor', label: 'Taylor Series', icon: SquareFunction },
];

const PRESETS: Array<{ label: string; expr: string }> = [
  { label: 'Polynomial', expr: 'x^3 - 3*x + 2' },
  { label: 'Trig', expr: 'sin(x)*cos(x)' },
  { label: 'Exponential', expr: 'exp(-x^2)' },
  { label: 'Rational', expr: '(x^2 + 1)/(x - 1)' },
  { label: 'Logarithmic', expr: 'ln(x^2 + 1)' },
  { label: 'Chain rule', expr: 'sin(x^2 + 3x)' },
  { label: 'u-substitution', expr: 'x*cos(x^2)' },
  { label: 'Product', expr: 'x^2*exp(x)' },
];

const NUMERIC_RULES: Array<{ id: NumericRule; label: string }> = [
  { id: 'simpson', label: "Simpson's rule" },
  { id: 'trapezoid', label: 'Trapezoidal' },
  { id: 'midpoint', label: 'Midpoint' },
  { id: 'left-riemann', label: 'Left Riemann' },
  { id: 'right-riemann', label: 'Right Riemann' },
];

const LIMIT_SIDES: Array<{ id: LimitSide; label: string }> = [
  { id: 'two-sided', label: 'Two-sided' },
  { id: 'left', label: 'Left (x⁻)' },
  { id: 'right', label: 'Right (x⁺)' },
];

const ANGLE_MODES: AngleMode[] = ['DEG', 'RAD', 'GRAD'];

function clampInt(v: number, lo: number, hi: number): number {
  if (!Number.isFinite(v)) return lo;
  return Math.max(lo, Math.min(hi, Math.trunc(v)));
}

function fmt(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return '—';
  return formatForInput(v);
}

/** Compile an expression in the given variable to a numeric function using the symbolic engine. */
function compileSymFn(
  expr: string,
  variable: string,
  angleMode: AngleMode
): { fn: ((x: number) => number | null) | null; error: string | null } {
  const parsed = parseSymbolic(expr, variable, angleMode);
  if (!parsed.ok) return { fn: null, error: parsed.error };
  return { fn: (x: number) => evalNumeric(parsed.node, variable, x), error: null };
}

function symStepsToPanel(steps: SymStep[]): SolutionStepItem[] {
  return steps.map((s) => ({ title: s.title, detail: s.detail, expressionState: s.expressionState }));
}


export default function CalculusWorkbench({ angleMode, onChangeAngleMode }: CalculusWorkbenchProps) {
  const [subMode, setSubMode] = useState<CalculusSubMode>('derivative');
  const [expr, setExpr] = useState('x^3 - 3*x + 2');
  const [variable, setVariable] = useState('x');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Derivative state
  const [order, setOrder] = useState('1');
  const [evalPoint, setEvalPoint] = useState('2');

  // Integral state
  const [integralMode, setIntegralMode] = useState<'indefinite' | 'definite'>('indefinite');
  const [boundA, setBoundA] = useState('0');
  const [boundB, setBoundB] = useState('2');
  const [rule, setRule] = useState<NumericRule>('simpson');
  const [intervals, setIntervals] = useState('200');

  // Limit state
  const [limitPoint, setLimitPoint] = useState('0');
  const [limitSide, setLimitSide] = useState<LimitSide>('two-sided');

  // Taylor state
  const [center, setCenter] = useState('0');
  const [taylorOrder, setTaylorOrder] = useState('4');

  const v = variable.trim() || 'x';

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
    } catch {
      // ignore
    }
  };

  // ------------------------------------------------------------------ Derivative
  const derivativeResult = useMemo(() => {
    const n = clampInt(Number(order), 1, 12);
    const parsed = parseSymbolic(expr, v, angleMode);
    if (!parsed.ok) return { ok: false as const, error: parsed.error };
    try {
      const first = symbolicDerivative(expr, v, angleMode);
      if (!first.ok) return { ok: false as const, error: first.error };
      const dn = simplify(nthSymbolicDerivative(parsed.node, v, n));
      const symbolicExpr = renderSym(dn);
      // numeric evaluation at point, when possible
      const x0 = Number(evalPoint);
      let numericAtPoint: number | null = null;
      if (Number.isFinite(x0)) numericAtPoint = evalNumeric(dn, v, x0);
      const steps =
        n === 1
          ? symStepsToPanel(first.steps)
          : [
              ...symStepsToPanel(first.steps),
              {
                title: `Repeat differentiation (order ${n})`,
                detail: `Apply d/d${v} ${n} times in total`,
                expressionState: symbolicExpr,
              },
            ];
      return { ok: true as const, symbolicExpr, numericAtPoint, steps, order: n };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Differentiation failed' };
    }
  }, [expr, v, angleMode, order, evalPoint]);

  // ------------------------------------------------------------------ Integral
  const indefiniteResult = useMemo(() => {
    if (subMode !== 'integral' || integralMode !== 'indefinite') return null;
    return indefiniteIntegral(expr, v, angleMode);
  }, [subMode, integralMode, expr, v, angleMode]);

  const definiteResult = useMemo(() => {
    if (subMode !== 'integral' || integralMode !== 'definite') return null;
    const a = Number(boundA);
    const b = Number(boundB);
    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      return { ok: false as const, error: 'Enter valid numeric bounds' };
    }
    const { fn, error } = compileSymFn(expr, v, angleMode);
    if (!fn) return { ok: false as const, error: error ?? 'Invalid expression' };
    const n = clampInt(Number(intervals), 1, 100000);
    try {
      const result = definiteIntegralNumeric(fn, a, b, rule, n);
      return { ok: true as const, result };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Integration failed' };
    }
  }, [subMode, integralMode, expr, v, angleMode, boundA, boundB, rule, intervals]);

  // ------------------------------------------------------------------ Limit
  const limitResult = useMemo(() => {
    if (subMode !== 'limit') return null;
    const point = Number(limitPoint);
    if (!Number.isFinite(point)) return { ok: false as const, error: 'Enter a valid limit point' };
    const { fn, error } = compileSymFn(expr, v, angleMode);
    if (!fn) return { ok: false as const, error: error ?? 'Invalid expression' };
    try {
      return { ok: true as const, result: computeLimit(fn, point, limitSide) };
    } catch (err) {
      return { ok: false as const, error: err instanceof Error ? err.message : 'Limit failed' };
    }
  }, [subMode, expr, v, angleMode, limitPoint, limitSide]);

  // ------------------------------------------------------------------ Taylor
  const taylorResult = useMemo(() => {
    if (subMode !== 'taylor') return null;
    const a = Number(center);
    if (!Number.isFinite(a)) return { ok: false as const, error: 'Enter a valid center' };
    const n = clampInt(Number(taylorOrder), 0, 24);
    return taylorSeries(expr, v, a, n, angleMode);
  }, [subMode, expr, v, angleMode, center, taylorOrder]);

  return (
    <div className="space-y-4">
      {/* Header + mode switch */}
      <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Calculus</h2>
          <div className="flex items-center gap-1" role="group" aria-label="Angle mode">
            {ANGLE_MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeAngleMode(m)}
                className={`px-2.5 sm:px-2 py-1 sm:py-0.5 min-h-[40px] sm:min-h-0 text-xs sm:text-[11px] font-medium rounded transition-colors ${
                  angleMode === m
                    ? 'bg-amber-600 text-white dark:bg-amber-500 dark:text-slate-950'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div
          role="group"
          aria-label="Calculus mode"
          className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto no-scrollbar max-w-full"
        >
          {SUB_MODES.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              data-ui-only="true"
              onClick={() => setSubMode(id)}
              className={`inline-flex items-center gap-1.5 px-3 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subMode === id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {/* Expression input */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="flex-1 min-w-0">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              f({v}) =
            </label>
            <input
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              placeholder="e.g. x^3 - 3*x + 2"
            />
          </div>
          <div className="w-full sm:w-24">
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Variable
            </label>
            <input
              type="text"
              value={variable}
              onChange={(e) => setVariable(e.target.value)}
              spellCheck={false}
              autoComplete="off"
              className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        {/* Presets */}
        <div className="flex sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => setExpr(p.expr)}
              className="px-2.5 sm:px-2 py-1 min-h-[40px] sm:min-h-0 text-xs sm:text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* ================= Derivative ================= */}
      {subMode === 'derivative' && (
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-3">
            <div className="w-full sm:w-28">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Order n
              </label>
              <input
                type="number"
                min={1}
                max={12}
                value={order}
                onChange={(e) => setOrder(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="w-full sm:w-36">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                Evaluate at {v}₀
              </label>
              <input
                type="text"
                value={evalPoint}
                onChange={(e) => setEvalPoint(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {!derivativeResult.ok ? (
            <p className="text-sm text-rose-600 dark:text-rose-400">{derivativeResult.error}</p>
          ) : (
            <>
              <ResultRow
                label={`f${derivativeResult.order === 1 ? '′' : `⁽${superscript(derivativeResult.order)}⁾`}(${v})`}
                value={derivativeResult.symbolicExpr}
                copyKey="deriv-expr"
                copiedKey={copiedKey}
                onCopy={copyValue}
              />
              {derivativeResult.numericAtPoint !== null && (
                <ResultRow
                  label={`f${derivativeResult.order === 1 ? '′' : `⁽${superscript(derivativeResult.order)}⁾`}(${evalPoint || '0'})`}
                  value={fmt(derivativeResult.numericAtPoint)}
                  copyKey="deriv-num"
                  copiedKey={copiedKey}
                  onCopy={copyValue}
                />
              )}
              <StepByStepPanel title="Differentiation Steps" steps={derivativeResult.steps} />
            </>
          )}
        </div>
      )}

      {/* ================= Integral ================= */}
      {subMode === 'integral' && (
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
          <div className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-full overflow-x-auto no-scrollbar">
            {(
              [
                { id: 'indefinite', label: 'Indefinite ∫ f dx' },
                { id: 'definite', label: 'Definite ∫ₐᵇ f dx' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setIntegralMode(m.id)}
                className={`px-3 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  integralMode === m.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {integralMode === 'indefinite' ? (
            !indefiniteResult || indefiniteResult.status === 'failed' ? (
              <>
                <p className="text-sm text-rose-600 dark:text-rose-400">
                  {indefiniteResult?.error ?? 'Could not find an elementary antiderivative.'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  No elementary closed form found — switch to a definite integral for a numerical value.
                </p>
                {indefiniteResult && indefiniteResult.steps.length > 0 && (
                  <StepByStepPanel title="Integration Steps" steps={symStepsToPanel(indefiniteResult.steps)} />
                )}
              </>
            ) : (
              <>
                <ResultRow
                  label={`∫ f(${v}) d${v}`}
                  value={indefiniteResult.expr ?? ''}
                  copyKey="integ-expr"
                  copiedKey={copiedKey}
                  onCopy={copyValue}
                />
                {indefiniteResult.verification.checked && (
                  <p className="text-xs text-slate-500 dark:text-slate-400">{indefiniteResult.verification.note}</p>
                )}
                <StepByStepPanel title="Integration Steps" steps={symStepsToPanel(indefiniteResult.steps)} />
              </>
            )
          ) : (
            <>
              <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-3">
                <div className="w-full sm:w-28">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Lower a</label>
                  <input
                    type="text"
                    value={boundA}
                    onChange={(e) => setBoundA(e.target.value)}
                    className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div className="w-full sm:w-28">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Upper b</label>
                  <input
                    type="text"
                    value={boundB}
                    onChange={(e) => setBoundB(e.target.value)}
                    className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
                <div className="col-span-2 sm:col-span-1 w-full sm:w-44">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Rule</label>
                  <select
                    value={rule}
                    onChange={(e) => setRule(e.target.value as NumericRule)}
                    className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  >
                    {NUMERIC_RULES.map((r) => (
                      <option key={r.id} value={r.id}>{r.label}</option>
                    ))}
                  </select>
                </div>
                <div className="w-full sm:w-28">
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Intervals</label>
                  <input
                    type="number"
                    min={1}
                    value={intervals}
                    onChange={(e) => setIntervals(e.target.value)}
                    className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                </div>
              </div>

              {definiteResult && !definiteResult.ok ? (
                <p className="text-sm text-rose-600 dark:text-rose-400">{definiteResult.error}</p>
              ) : definiteResult && definiteResult.ok ? (
                <>
                  <ResultRow
                    label={`∫ from ${boundA || '0'} to ${boundB || '0'}`}
                    value={fmt(definiteResult.result.value)}
                    copyKey="definite-val"
                    copiedKey={copiedKey}
                    onCopy={copyValue}
                  />
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {definiteResult.result.note}
                    {definiteResult.result.errorEstimate !== null &&
                      ` · error estimate ≈ ${definiteResult.result.errorEstimate.toExponential(2)}`}
                    {` · ${definiteResult.result.intervals} intervals`}
                  </p>
                </>
              ) : null}
            </>
          )}
        </div>
      )}

      {/* ================= Limit ================= */}
      {subMode === 'limit' && (
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-3">
            <div className="w-full sm:w-32">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                {v} →
              </label>
              <input
                type="text"
                value={limitPoint}
                onChange={(e) => setLimitPoint(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="w-full sm:w-44">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Side</label>
              <select
                value={limitSide}
                onChange={(e) => setLimitSide(e.target.value as LimitSide)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              >
                {LIMIT_SIDES.map((s) => (
                  <option key={s.id} value={s.id}>{s.label}</option>
                ))}
              </select>
            </div>
          </div>

          {limitResult && !limitResult.ok ? (
            <p className="text-sm text-rose-600 dark:text-rose-400">{limitResult.error}</p>
          ) : limitResult && limitResult.ok ? (
            <>
              <ResultRow
                label={`lim ${v}→${limitPoint || '0'}`}
                value={limitResult.result.display}
                copyKey="limit-val"
                copiedKey={copiedKey}
                onCopy={copyValue}
              />
              <p className="text-xs text-slate-500 dark:text-slate-400">{limitResult.result.note}</p>
              {limitResult.result.trace.length > 0 && (
                <details className="text-xs">
                  <summary className="cursor-pointer py-1.5 sm:py-0 text-slate-500 dark:text-slate-400">Approach trace</summary>
                  <div className="mt-2 max-h-48 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
                    <table className="w-full font-mono tabular-nums">
                      <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400">
                        <tr><th className="px-2 py-1 text-left">h</th><th className="px-2 py-1 text-left">value</th></tr>
                      </thead>
                      <tbody>
                        {limitResult.result.trace.map((t, i) => (
                          <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                            <td className="px-2 py-1 text-slate-600 dark:text-slate-300">{t.h}</td>
                            <td className="px-2 py-1 text-slate-600 dark:text-slate-300">{t.value === null ? '—' : fmt(t.value)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
            </>
          ) : null}
        </div>
      )}

      {/* ================= Taylor ================= */}
      {subMode === 'taylor' && (
        <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-3">
            <div className="w-full sm:w-32">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Center a</label>
              <input
                type="text"
                value={center}
                onChange={(e) => setCenter(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
            <div className="w-full sm:w-28">
              <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">Order n</label>
              <input
                type="number"
                min={0}
                max={24}
                value={taylorOrder}
                onChange={(e) => setTaylorOrder(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
            </div>
          </div>

          {taylorResult && !taylorResult.ok ? (
            <p className="text-sm text-rose-600 dark:text-rose-400">{taylorResult.error}</p>
          ) : taylorResult && taylorResult.ok ? (
            <>
              <ResultRow
                label={`P${sub(taylorResult.result.order)}(${v})`}
                value={taylorResult.result.expr}
                copyKey="taylor-expr"
                copiedKey={copiedKey}
                onCopy={copyValue}
              />
              {center.trim() === '0' || Number(center) === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">Maclaurin series (center a = 0).</p>
              ) : null}
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {taylorResult.result.exact ? 'Exact polynomial match.' : taylorResult.result.errorNote}
              </p>
              <details className="text-xs">
                <summary className="cursor-pointer text-slate-500 dark:text-slate-400">Terms &amp; coefficients</summary>
                <ul className="mt-2 space-y-1 font-mono text-slate-600 dark:text-slate-300">
                  {taylorResult.result.terms.map((t, k) => (
                    <li key={k}>
                      <span className="text-slate-400 dark:text-slate-500">k={k}:</span> {t}{' '}
                      <span className="text-slate-400 dark:text-slate-500">
                        (c{sub(k)} = {taylorResult.result.coefficients[k]})
                      </span>
                    </li>
                  ))}
                </ul>
              </details>
            </>
          ) : null}
        </div>
      )}
    </div>
  );
}

function superscript(n: number): string {
  const map: Record<string, string> = { '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴', '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹' };
  return String(n).split('').map((c) => map[c] ?? c).join('');
}

function sub(n: number): string {
  const map: Record<string, string> = { '0': '₀', '1': '₁', '2': '₂', '3': '₃', '4': '₄', '5': '₅', '6': '₆', '7': '₇', '8': '₈', '9': '₉' };
  return String(n).split('').map((c) => map[c] ?? c).join('');
}

interface ResultRowProps {
  label: string;
  value: string;
  copyKey: string;
  copiedKey: string | null;
  onCopy: (key: string, val: string) => void;
}

function ResultRow({ label, value, copyKey, copiedKey, onCopy }: ResultRowProps) {
  return (
    <div className="flex items-center justify-between gap-2 p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50">
      <div className="min-w-0">
        <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">{label}</p>
        <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 break-all">{value}</p>
      </div>
      <button
        type="button"
        data-ui-only="true"
        onClick={() => onCopy(copyKey, value)}
        className="shrink-0 inline-flex items-center gap-1 px-3 sm:px-2 py-1.5 sm:py-1 min-h-[44px] sm:min-h-0 text-xs sm:text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
        aria-label={`Copy ${label}`}
      >
        {copiedKey === copyKey ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
        <span>{copiedKey === copyKey ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  );
}
