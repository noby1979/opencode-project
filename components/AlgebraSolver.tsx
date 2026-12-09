'use client';

import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Calculator, Check, Copy, LineChart } from 'lucide-react';
import QuadraticSolver, { type QuadraticState } from './QuadraticSolver';
import {
  solveAlgebraEquation,
  solveLinearSystem2,
  solveLinearSystem3,
} from '@/lib/algebra';
import { formatForInput } from '@/lib/math-engine';
import type { AngleMode } from '@/lib/types';
import StepByStepPanel from './StepByStepPanel';

export type AlgebraSubMode = 'equation' | 'quadratic' | 'system';

interface AlgebraSolverProps {
  subMode: AlgebraSubMode;
  onChangeSubMode: (mode: AlgebraSubMode) => void;
  equationInput: string;
  onChangeEquationInput: (val: string) => void;
  angleMode: AngleMode;
  onChangeAngleMode: (mode: AngleMode) => void;
  quadraticState: QuadraticState;
  onChangeQuadraticState: (next: QuadraticState) => void;
  onLogQuadratic: (payload: {
    a: number;
    b: number;
    c: number;
    equationDisplay: string;
    rootsSummary: string;
    natureLabel: string;
  }) => void;
  onLogAlgebra: (payload: {
    subMode: 'equation' | 'system';
    equationDisplay: string;
    solutionSummary: string;
    classification: string;
    rawInput: string;
  }) => void;
  onOpenInGrapher: (expression: string) => void;
  onOpenMultipleInGrapher: (expressions: string[]) => void;
  onSendToCalculator: (value: number) => void;
}

const EQUATION_PRESETS = [
  { label: 'Linear', eq: '3x + 7 = 22' },
  { label: 'Distributive', eq: '2(x - 3) + 4 = 5x - 10' },
  { label: 'Quadratic', eq: 'x^2 - 5x + 6 = 0' },
  { label: 'Cubic', eq: 'x^3 - 6x^2 + 11x - 6 = 0' },
  { label: 'Exponential', eq: '2^x = 32' },
  { label: 'Trigonometric', eq: 'sin(x) = 0.5' },
];

export default function AlgebraSolver({
  subMode,
  onChangeSubMode,
  equationInput,
  onChangeEquationInput,
  angleMode,
  onChangeAngleMode,
  quadraticState,
  onChangeQuadraticState,
  onLogQuadratic,
  onLogAlgebra,
  onOpenInGrapher,
  onOpenMultipleInGrapher,
  onSendToCalculator,
}: AlgebraSolverProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);

  // Linear system state
  const [sysSize, setSysSize] = useState<2 | 3>(2);
  const [sys2, setSys2] = useState({
    a1: '2',
    b1: '3',
    c1: '13',
    a2: '1',
    b2: '-1',
    c2: '-1',
  });
  const [sys3, setSys3] = useState([
    ['1', '1', '1', '6'],
    ['0', '2', '5', '-4'],
    ['2', '5', '-1', '27'],
  ]);

  const equationOutcome = useMemo(() => {
    try {
      return {
        solution: solveAlgebraEquation(equationInput, angleMode),
        error: null as string | null,
      };
    } catch (err) {
      return {
        solution: null,
        error: err instanceof Error ? err.message : 'Unable to parse equation',
      };
    }
  }, [equationInput, angleMode]);

  const systemOutcome = useMemo(() => {
    try {
      if (sysSize === 2) {
        const vals = [sys2.a1, sys2.b1, sys2.c1, sys2.a2, sys2.b2, sys2.c2].map((s) =>
          Number(s.trim())
        );
        if (vals.some((v) => !Number.isFinite(v))) {
          return { solution: null, error: 'Enter valid numeric coefficients' };
        }
        return {
          solution: solveLinearSystem2(
            vals[0],
            vals[1],
            vals[2],
            vals[3],
            vals[4],
            vals[5]
          ),
          error: null as string | null,
        };
      }
      const mat = sys3.map((row) => row.map((s) => Number(s.trim())));
      if (mat.some((row) => row.some((v) => !Number.isFinite(v)))) {
        return { solution: null, error: 'Enter valid numeric coefficients' };
      }
      return { solution: solveLinearSystem3(mat), error: null as string | null };
    } catch (err) {
      return {
        solution: null,
        error: err instanceof Error ? err.message : 'Invalid linear system',
      };
    }
  }, [sysSize, sys2, sys3]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1500);
    } catch {
      // ignore
    }
  };

  const handleLogEquation = () => {
    const sol = equationOutcome.solution;
    if (!sol) return;
    const summary =
      sol.roots.length > 0
        ? sol.roots
            .map((r, i) =>
              sol.roots.length === 1
                ? `${sol.variable} = ${formatForInput(r)}`
                : `${sol.variable}${i + 1} = ${formatForInput(r)}`
            )
            .join(', ')
        : sol.classification;
    onLogAlgebra({
      subMode: 'equation',
      equationDisplay: sol.equationInput,
      solutionSummary: summary,
      classification: sol.classification,
      rawInput: equationInput,
    });
    setLogged(true);
    setTimeout(() => setLogged(false), 1500);
  };

  const handleLogSystem = () => {
    const sol = systemOutcome.solution;
    if (!sol) return;
    const eqDisplay =
      sysSize === 2
        ? `${sys2.a1}x + ${sys2.b1}y = ${sys2.c1}; ${sys2.a2}x + ${sys2.b2}y = ${sys2.c2}`
        : `3×3 System (det=${formatForInput(sol.determinant)})`;
    const summary =
      sol.status === 'unique'
        ? sol.values
            .map((v, i) => `${['x', 'y', 'z'][i]} = ${formatForInput(v)}`)
            .join(', ')
        : sol.status === 'infinite'
        ? 'Infinitely many solutions'
        : 'No solution';
    onLogAlgebra({
      subMode: 'system',
      equationDisplay: eqDisplay,
      solutionSummary: summary,
      classification: `${sysSize}×${sysSize} Linear System`,
      rawInput: eqDisplay,
    });
    setLogged(true);
    setTimeout(() => setLogged(false), 1500);
  };

  return (
    <div className="space-y-4">
      {/* Unified Algebra Mode Bar */}
      <div className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Algebra solver tools"
          className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-full overflow-x-auto no-scrollbar"
        >
          {(
            [
              { id: 'equation', label: 'Equation Solver' },
              { id: 'quadratic', label: 'Quadratic (ax²+bx+c)' },
              { id: 'system', label: 'Systems (2×2 / 3×3)' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              data-ui-only="true"
              role="tab"
              aria-selected={subMode === tab.id}
              onClick={() => onChangeSubMode(tab.id)}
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

        {subMode === 'equation' && (
          <div className="flex items-center gap-1">
            {(['RAD', 'DEG', 'GRAD'] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeAngleMode(m)}
                className={`px-2.5 sm:px-2 py-1 min-h-[40px] sm:min-h-0 text-xs sm:text-[11px] font-mono rounded transition-colors ${
                  angleMode === m
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Sub-mode 1: General Equation Solver */}
      {subMode === 'equation' && (
        <section
          aria-label="General Algebra Equation Solver"
          className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-5"
        >
          <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
            {EQUATION_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => onChangeEquationInput(p.eq)}
                className="px-2.5 py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                {p.label}: <span className="font-mono">{p.eq}</span>
              </button>
            ))}
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 focus-within:border-amber-500">
            <label
              htmlFor="algebra-eq-input"
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              Algebraic Equation (supports linear, quadratic, polynomial, trig, exponential)
            </label>
            <input
              id="algebra-eq-input"
              type="text"
              value={equationInput}
              onChange={(e) => onChangeEquationInput(e.target.value)}
              placeholder="e.g. 2(x - 3) + 4 = 5x - 10"
              className="w-full bg-transparent font-mono tabular-nums text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>

          {equationOutcome.error ? (
            <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300">
              {equationOutcome.error}
            </div>
          ) : (
            equationOutcome.solution && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0 flex-1">
                    <div className="text-xs font-mono text-amber-700 dark:text-amber-400 font-medium">
                      {equationOutcome.solution.classification}
                    </div>
                    <p className="font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100 break-words">
                      {equationOutcome.solution.equationInput}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMultipleInGrapher(
                          equationOutcome.solution!.graphExpressions
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                    >
                      <LineChart className="w-3.5 h-3.5" />
                      <span>Plot LHS & RHS</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLogEquation}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap"
                    >
                      {logged ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                      <span>{logged ? 'Logged' : 'Log to History'}</span>
                    </button>
                  </div>
                </div>

                {/* Solutions */}
                <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-3">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Solution Set
                  </p>

                  {equationOutcome.solution.roots.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {equationOutcome.solution.roots.map((root, idx) => {
                        const frac = equationOutcome.solution!.exactFractions[idx];
                        const rootStr = formatForInput(root);
                        const label =
                          equationOutcome.solution!.roots.length === 1
                            ? equationOutcome.solution!.variable
                            : `${equationOutcome.solution!.variable}${idx + 1}`;
                        return (
                          <div
                            key={`${label}-${idx}`}
                            className="flex items-center justify-between gap-2 p-2.5 rounded-md bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800"
                          >
                            <div className="font-mono tabular-nums text-base sm:text-lg font-semibold text-amber-700 dark:text-amber-400 min-w-0 break-all">
                              <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">
                                {label} =
                              </span>
                              {frac ? `${frac} (${rootStr})` : rootStr}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onSendToCalculator(root)}
                                title="Send to Calculator"
                                aria-label={`Send ${label} to Calculator`}
                                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded text-slate-500 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                <Calculator className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                data-ui-only="true"
                                onClick={() => handleCopy(label, rootStr)}
                                title="Copy value"
                                aria-label={`Copy ${label} value`}
                                className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                              >
                                {copiedKey === label ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : equationOutcome.solution.quadraticDetail?.complexRoots.length ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {equationOutcome.solution.quadraticDetail.complexRoots.map(
                        (cr, idx) => (
                          <div
                            key={idx}
                            className="p-2.5 rounded-md bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 font-mono tabular-nums text-base font-semibold text-amber-700 dark:text-amber-400"
                          >
                            {equationOutcome.solution!.variable}
                            {idx + 1} = {formatForInput(cr.real)}{' '}
                            {cr.imag >= 0 ? '+' : '-'} {formatForInput(Math.abs(cr.imag))}i
                          </div>
                        )
                      )}
                    </div>
                  ) : (
                    <p className="font-mono text-sm text-slate-700 dark:text-slate-300">
                      {equationOutcome.solution.classification}
                    </p>
                  )}
                </div>

                {/* Steps */}
                <StepByStepPanel
                  title="Step-by-Step Algebraic Derivation"
                  steps={equationOutcome.solution.steps}
                />
              </div>
            )
          )}
        </section>
      )}

      {/* Sub-mode 2: Full Quadratic Solver */}
      {subMode === 'quadratic' && (
        <QuadraticSolver
          state={quadraticState}
          onChangeState={onChangeQuadraticState}
          onLogQuadratic={onLogQuadratic}
          onOpenInGrapher={onOpenInGrapher}
          onSendToCalculator={onSendToCalculator}
        />
      )}

      {/* Sub-mode 3: 2x2 / 3x3 Linear Systems */}
      {subMode === 'system' && (
        <section
          aria-label="Linear Systems Solver"
          className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
              {([2, 3] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setSysSize(sz)}
                  className={`px-3 py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md transition-colors ${
                    sysSize === sz
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {sz}×{sz} System
                </button>
              ))}
            </div>
            <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
              {sysSize === 2 ? 'ax + by = c' : 'ax + by + cz = d'}
            </span>
          </div>

          {sysSize === 2 ? (
            <div className="space-y-2.5">
              {(
                [
                  { row: 1, aKey: 'a1', bKey: 'b1', cKey: 'c1' },
                  { row: 2, aKey: 'a2', bKey: 'b2', cKey: 'c2' },
                ] as const
              ).map(({ row, aKey, bKey, cKey }) => (
                <div
                  key={row}
                  className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 font-mono tabular-nums"
                >
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Equation ${row} x coefficient`}
                    value={sys2[aKey]}
                    onChange={(e) =>
                      setSys2((p) => ({ ...p, [aKey]: e.target.value }))
                    }
                    className="w-16 min-h-[44px] sm:min-h-0 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center text-base sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                  <span className="text-sm text-slate-500">x +</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Equation ${row} y coefficient`}
                    value={sys2[bKey]}
                    onChange={(e) =>
                      setSys2((p) => ({ ...p, [bKey]: e.target.value }))
                    }
                    className="w-16 min-h-[44px] sm:min-h-0 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center text-base sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                  <span className="text-sm text-slate-500">y =</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={`Equation ${row} constant`}
                    value={sys2[cKey]}
                    onChange={(e) =>
                      setSys2((p) => ({ ...p, [cKey]: e.target.value }))
                    }
                    className="w-16 min-h-[44px] sm:min-h-0 px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center text-base sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-2.5">
              {sys3.map((row, rIdx) => (
                <div
                  key={rIdx}
                  className="flex items-center gap-1.5 sm:gap-2 p-2.5 sm:p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 font-mono tabular-nums"
                >
                  {(['x +', 'y +', 'z =', ''] as const).map((lbl, cIdx) => (
                    <React.Fragment key={cIdx}>
                      <input
                        type="text"
                        inputMode="decimal"
                        aria-label={`Row ${rIdx + 1} column ${cIdx + 1}`}
                        value={row[cIdx]}
                        onChange={(e) => {
                          const val = e.target.value;
                          setSys3((prev) =>
                            prev.map((r, ri) =>
                              ri === rIdx
                                ? r.map((cell, ci) => (ci === cIdx ? val : cell))
                                : r
                            )
                          );
                        }}
                        className="flex-1 min-w-[42px] sm:flex-none sm:w-16 min-h-[44px] sm:min-h-0 px-1.5 sm:px-2 py-1 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-center text-base sm:text-sm font-semibold text-slate-900 dark:text-slate-100"
                      />
                      {lbl && <span className="text-xs sm:text-sm text-slate-500 shrink-0">{lbl}</span>}
                    </React.Fragment>
                  ))}
                </div>
              ))}
            </div>
          )}

          {systemOutcome.error ? (
            <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300">
              {systemOutcome.error}
            </div>
          ) : (
            systemOutcome.solution && (
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1 min-w-0">
                    <span className="text-xs font-mono text-amber-700 dark:text-amber-400">
                      det(A) = {formatForInput(systemOutcome.solution.determinant)}
                    </span>
                    <div className="flex flex-wrap items-center gap-4 font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100">
                      {systemOutcome.solution.status === 'unique' ? (
                        systemOutcome.solution.values.map((v, i) => {
                          const frac = systemOutcome.solution!.fractions[i];
                          return (
                            <span key={i}>
                              {['x', 'y', 'z'][i]} ={' '}
                              <span className="text-amber-700 dark:text-amber-400">
                                {frac ? `${frac} (${formatForInput(v)})` : formatForInput(v)}
                              </span>
                            </span>
                          );
                        })
                      ) : (
                        <span>
                          {systemOutcome.solution.status === 'infinite'
                            ? 'Infinitely many solutions (Dependent)'
                            : 'No solution (Inconsistent)'}
                        </span>
                      )}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogSystem}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap"
                  >
                    {logged ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    <span>{logged ? 'Logged' : 'Log to History'}</span>
                  </button>
                </div>

                <StepByStepPanel
                  title="Step-by-Step Elimination & Determinant"
                  steps={systemOutcome.solution.steps}
                />
              </div>
            )
          )}
        </section>
      )}
    </div>
  );
}
