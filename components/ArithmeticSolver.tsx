'use client';

import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Calculator, Check, Copy } from 'lucide-react';
import {
  analyzeInteger,
  evaluateArithmeticWithSteps,
  solveFractionOp,
} from '@/lib/arithmetic';
import type { AngleMode, NotationMode } from '@/lib/types';
import StepByStepPanel from './StepByStepPanel';

type ArithmeticSubMode = 'pemdas' | 'fractions' | 'number-theory';

interface ArithmeticSolverProps {
  onLogCalculation: (payload: {
    expression: string;
    value: number;
    formatted: string;
    angleMode?: AngleMode;
    notationMode?: NotationMode;
  }) => void;
  onSendToCalculator: (value: number) => void;
}

const ARITH_PRESETS = [
  '3 + 4 * (2^3 - 5) / 6',
  '(18 + 6) / 4 + 5^2',
  'sqrt(144) + 17 % 5 * 4',
  '2 * (3 + 4 * 5) - 6^2 / 3',
];

export default function ArithmeticSolver({
  onLogCalculation,
  onSendToCalculator,
}: ArithmeticSolverProps) {
  const [subMode, setSubMode] = useState<ArithmeticSubMode>('pemdas');

  // PEMDAS state
  const [expr, setExpr] = useState('3 + 4 * (2^3 - 5) / 6');

  // Fraction state
  const [n1, setN1] = useState('3');
  const [d1, setD1] = useState('4');
  const [fracOp, setFracOp] = useState<'+' | '-' | '*' | '/'>('+');
  const [n2, setN2] = useState('5');
  const [d2, setD2] = useState('6');

  // Number theory state
  const [intN, setIntN] = useState('360');
  const [intM, setIntM] = useState('144');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);

  const pemdasOutcome = useMemo(() => {
    try {
      return { result: evaluateArithmeticWithSteps(expr), error: null as string | null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Invalid arithmetic expression',
      };
    }
  }, [expr]);

  const fractionOutcome = useMemo(() => {
    try {
      const a = Number(n1.trim());
      const b = Number(d1.trim());
      const c = Number(n2.trim());
      const d = Number(d2.trim());
      return { result: solveFractionOp(a, b, fracOp, c, d), error: null as string | null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Invalid fraction inputs',
      };
    }
  }, [n1, d1, fracOp, n2, d2]);

  const numberTheoryOutcome = useMemo(() => {
    try {
      const n = Number(intN.trim());
      const mTrim = intM.trim();
      const m = mTrim === '' ? null : Number(mTrim);
      return { result: analyzeInteger(n, m), error: null as string | null };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Invalid integer input',
      };
    }
  }, [intN, intM]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1500);
    } catch {
      // ignore
    }
  };

  const handleLogPemdas = () => {
    if (!pemdasOutcome.result) return;
    onLogCalculation({
      expression: expr.trim(),
      value: pemdasOutcome.result.value,
      formatted: pemdasOutcome.result.formatted,
      angleMode: 'DEG',
      notationMode: 'DEC',
    });
    setLogged(true);
    setTimeout(() => setLogged(false), 1500);
  };

  const handleLogFraction = () => {
    if (!fractionOutcome.result) return;
    const opSym = fracOp === '*' ? '×' : fracOp === '/' ? '÷' : fracOp;
    const decVal = fractionOutcome.result.num / fractionOutcome.result.den;
    onLogCalculation({
      expression: `(${n1}/${d1}) ${opSym} (${n2}/${d2})`,
      value: decVal,
      formatted: `${fractionOutcome.result.simplified} (${fractionOutcome.result.decimal})`,
      angleMode: 'DEG',
      notationMode: 'DEC',
    });
    setLogged(true);
    setTimeout(() => setLogged(false), 1500);
  };

  return (
    <section
      aria-label="Arithmetic Solver"
      className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-5"
    >
      {/* Sub-mode switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Arithmetic tools"
          className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-full overflow-x-auto no-scrollbar"
        >
          {(
            [
              { id: 'pemdas', label: 'Order of Operations' },
              { id: 'fractions', label: 'Exact Fractions' },
              { id: 'number-theory', label: 'Factors & GCD/LCM' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-ui-only="true"
              role="tab"
              aria-selected={subMode === tab.id}
              onClick={() => setSubMode(tab.id)}
              className={`px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subMode === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {subMode === 'pemdas'
            ? 'PEMDAS / BODMAS step reducer'
            : subMode === 'fractions'
            ? 'Exact rational arithmetic'
            : 'Prime factorization & Euclidean GCD'}
        </span>
      </div>

      {/* Mode 1: PEMDAS Expression Solver */}
      {subMode === 'pemdas' && (
        <div className="space-y-4">
          <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
            {ARITH_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setExpr(preset)}
                className="px-2.5 py-1 min-h-[40px] sm:min-h-0 text-xs font-mono rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                {preset}
              </button>
            ))}
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 focus-within:border-amber-500">
            <label
              htmlFor="arith-expr-input"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Arithmetic Expression (+, -, *, /, ^, %, sqrt, abs)
            </label>
            <input
              id="arith-expr-input"
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              placeholder="3 + 4 * (2^3 - 5) / 6"
              className="w-full bg-transparent font-mono tabular-nums text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>

          {pemdasOutcome.error ? (
            <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300">
              {pemdasOutcome.error}
            </div>
          ) : (
            pemdasOutcome.result && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Exact Result
                    </div>
                    <div className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-amber-700 dark:text-amber-400 break-all">
                      = {pemdasOutcome.result.formatted}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                      {pemdasOutcome.result.fraction && (
                        <span>Fraction: {pemdasOutcome.result.fraction}</span>
                      )}
                      {pemdasOutcome.result.mixedNumber && (
                        <span>Mixed: {pemdasOutcome.result.mixedNumber}</span>
                      )}
                      <span>Sci: {pemdasOutcome.result.scientific}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSendToCalculator(pemdasOutcome.result!.value)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                    >
                      <Calculator className="w-3.5 h-3.5" />
                      <span>Use in Calculator</span>
                    </button>
                    <button
                      type="button"
                      data-ui-only="true"
                      onClick={() =>
                        handleCopy('pemdas', pemdasOutcome.result!.formatted)
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                    >
                      {copiedKey === 'pemdas' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>Copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogPemdas}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap"
                    >
                      {logged ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Logged</span>
                        </>
                      ) : (
                        <>
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          <span>Log</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <StepByStepPanel
                  title="Step-by-Step PEMDAS Reduction"
                  steps={pemdasOutcome.result.steps.map((step) => ({
                    title: step.label,
                    detail: step.detail,
                    expressionState: step.expressionState,
                  }))}
                />
              </div>
            )
          )}
        </div>
      )}

      {/* Mode 2: Exact Fractions */}
      {subMode === 'fractions' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-col items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                aria-label="First numerator"
                value={n1}
                onChange={(e) => setN1(e.target.value)}
                className="w-28 sm:w-24 min-h-[44px] sm:min-h-0 text-center bg-transparent font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100 focus:outline-none border-b border-slate-300 dark:border-slate-700 pb-1"
              />
              <input
                type="text"
                inputMode="numeric"
                aria-label="First denominator"
                value={d1}
                onChange={(e) => setD1(e.target.value)}
                className="w-28 sm:w-24 min-h-[44px] sm:min-h-0 text-center bg-transparent font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100 focus:outline-none pt-0.5"
              />
            </div>

            <div className="flex items-center justify-center gap-1.5 sm:gap-1">
              {(['+', '-', '*', '/'] as const).map((op) => (
                <button
                  key={op}
                  type="button"
                  onClick={() => setFracOp(op)}
                  className={`w-11 h-11 sm:w-9 sm:h-9 rounded-lg font-mono text-base font-semibold border transition-colors flex items-center justify-center ${
                    fracOp === op
                      ? 'bg-amber-600 border-amber-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {op === '*' ? '×' : op === '/' ? '÷' : op}
                </button>
              ))}
            </div>

            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-col items-center gap-1.5">
              <input
                type="text"
                inputMode="numeric"
                aria-label="Second numerator"
                value={n2}
                onChange={(e) => setN2(e.target.value)}
                className="w-28 sm:w-24 min-h-[44px] sm:min-h-0 text-center bg-transparent font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100 focus:outline-none border-b border-slate-300 dark:border-slate-700 pb-1"
              />
              <input
                type="text"
                inputMode="numeric"
                aria-label="Second denominator"
                value={d2}
                onChange={(e) => setD2(e.target.value)}
                className="w-28 sm:w-24 min-h-[44px] sm:min-h-0 text-center bg-transparent font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100 focus:outline-none pt-0.5"
              />
            </div>
          </div>

          {fractionOutcome.error ? (
            <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300">
              {fractionOutcome.error}
            </div>
          ) : (
            fractionOutcome.result && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Simplified Rational Result
                    </div>
                    <div className="font-mono tabular-nums text-2xl font-semibold text-amber-700 dark:text-amber-400 break-all">
                      = {fractionOutcome.result.simplified}
                    </div>
                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-500 dark:text-slate-400">
                      {fractionOutcome.result.mixedNumber && (
                        <span>Mixed: {fractionOutcome.result.mixedNumber}</span>
                      )}
                      <span>Decimal: {fractionOutcome.result.decimal}</span>
                      <span>Percent: {fractionOutcome.result.percentage}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogFraction}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap"
                  >
                    {logged ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    <span>{logged ? 'Logged' : 'Log to History'}</span>
                  </button>
                </div>

                <StepByStepPanel
                  title="Step-by-Step Fraction Solution"
                  steps={fractionOutcome.result.steps.map((s, idx) => ({
                    title:
                      idx === 0
                        ? 'Apply fraction rule'
                        : idx === fractionOutcome.result!.steps.length - 1 &&
                          fractionOutcome.result!.steps.length > 1
                        ? 'Simplify to lowest terms'
                        : `Reduction ${idx}`,
                    detail: s,
                  }))}
                />
              </div>
            )
          )}
        </div>
      )}

      {/* Mode 3: Factors, Primality, GCD & LCM */}
      {subMode === 'number-theory' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 focus-within:border-amber-500">
              <label
                htmlFor="nt-n"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Primary Integer n (Factorization & Divisors)
              </label>
              <input
                id="nt-n"
                type="text"
                inputMode="numeric"
                value={intN}
                onChange={(e) => setIntN(e.target.value)}
                placeholder="360"
                className="w-full bg-transparent font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 focus-within:border-amber-500">
              <label
                htmlFor="nt-m"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Second Integer m (Optional for GCD / LCM)
              </label>
              <input
                id="nt-m"
                type="text"
                inputMode="numeric"
                value={intM}
                onChange={(e) => setIntM(e.target.value)}
                placeholder="144"
                className="w-full bg-transparent font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
              />
            </div>
          </div>

          {numberTheoryOutcome.error ? (
            <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300">
              {numberTheoryOutcome.error}
            </div>
          ) : (
            numberTheoryOutcome.result && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-3">
                  <div>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      Prime Factorization · {numberTheoryOutcome.result.isPrime ? 'Prime' : 'Composite'} · {numberTheoryOutcome.result.parity}
                    </span>
                    <p className="mt-1 font-mono tabular-nums text-xl font-semibold text-amber-700 dark:text-amber-400 break-words">
                      {numberTheoryOutcome.result.n} = {numberTheoryOutcome.result.factorization}
                    </p>
                  </div>

                  <div>
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                      Positive Divisors ({numberTheoryOutcome.result.divisors.length})
                    </span>
                    <p className="mt-1 font-mono tabular-nums text-xs text-slate-800 dark:text-slate-200 leading-relaxed break-words">
                      {numberTheoryOutcome.result.divisors.slice(0, 60).join(', ')}
                      {numberTheoryOutcome.result.divisors.length > 60 ? ' ...' : ''}
                    </p>
                  </div>
                </div>

                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-2.5">
                  {numberTheoryOutcome.result.gcdWithM !== undefined ? (
                    <>
                      <div className="grid grid-cols-2 gap-3 font-mono tabular-nums">
                        <div>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">
                            GCD({numberTheoryOutcome.result.n}, {intM})
                          </span>
                          <span className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                            {numberTheoryOutcome.result.gcdWithM.toLocaleString('en-US')}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-slate-500 dark:text-slate-400">
                            LCM({numberTheoryOutcome.result.n}, {intM})
                          </span>
                          <span className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                            {numberTheoryOutcome.result.lcmWithM?.toLocaleString('en-US')}
                          </span>
                        </div>
                      </div>
                      {numberTheoryOutcome.result.euclideanSteps && (
                        <div className="pt-2">
                          <StepByStepPanel
                            title="Euclidean Algorithm Steps"
                            steps={numberTheoryOutcome.result.euclideanSteps.map(
                              (st, idx) => ({
                                title: st.startsWith('GCD')
                                  ? 'Greatest Common Divisor'
                                  : `Division Step ${idx + 1}`,
                                detail: st,
                              })
                            )}
                          />
                        </div>
                      )}
                    </>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Enter a second integer m to compute Greatest Common Divisor (GCD), Least Common Multiple (LCM), and Euclidean steps.
                    </p>
                  )}
                </div>
              </div>
            )
          )}
        </div>
      )}
    </section>
  );
}
