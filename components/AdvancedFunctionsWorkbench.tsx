'use client';

import React, { useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Copy,
  Check,
  Grid,
  LineChart,
  ListOrdered,
  Orbit,
  Plus,
  Sigma,
} from 'lucide-react';
import {
  analyzeCalculus,
  analyzeComplex,
  analyzeMatrices,
  analyzeStatistics,
  type ComplexOp,
  type MatrixBinaryOp,
  type MatrixSize,
} from '@/lib/advanced-math';
import { formatForInput } from '@/lib/math-engine';
import type { AngleMode } from '@/lib/types';
import StepByStepPanel from './StepByStepPanel';

export type AdvancedSubMode = 'calculus' | 'complex' | 'matrix' | 'statistics';

interface AdvancedFunctionsWorkbenchProps {
  angleMode: AngleMode;
  onChangeAngleMode: (mode: AngleMode) => void;
  onLogAdvanced: (payload: {
    subMode: AdvancedSubMode;
    expressionDisplay: string;
    resultSummary: string;
    numericValue?: number;
  }) => void;
  onSendToCalculator: (value: number) => void;
  onOpenMultipleInGrapher: (expressions: string[]) => void;
}

const CALCULUS_PRESETS = [
  { label: 'Cubic Curve', expr: 'x^3 - 3*x + 2', x0: '2', a: '0', b: '2' },
  { label: 'Gaussian e^(-x²)', expr: 'exp(-x^2)', x0: '0', a: '-2', b: '2' },
  { label: 'Damped Sine', expr: 'exp(-0.2*x)*sin(2*x)', x0: '0', a: '0', b: '3.14159' },
  { label: 'Sinc Wave', expr: 'sinc(x)', x0: '0', a: '-3.14159', b: '3.14159' },
];

const COMPLEX_OPS: Array<{ id: ComplexOp; label: string; binary: boolean }> = [
  { id: 'add', label: 'z₁ + z₂', binary: true },
  { id: 'sub', label: 'z₁ − z₂', binary: true },
  { id: 'mul', label: 'z₁ · z₂', binary: true },
  { id: 'div', label: 'z₁ / z₂', binary: true },
  { id: 'pow', label: 'z₁ⁿ', binary: false },
  { id: 'sqrt', label: '√z₁', binary: false },
  { id: 'exp', label: 'e^z₁', binary: false },
  { id: 'ln', label: 'ln(z₁)', binary: false },
  { id: 'sin', label: 'sin(z₁)', binary: false },
  { id: 'cos', label: 'cos(z₁)', binary: false },
  { id: 'conj', label: 'conj(z₁)', binary: false },
];

const DEFAULT_MATRIX_A = [
  ['4', '2', '1', '0'],
  ['1', '3', '0', '2'],
  ['0', '1', '5', '1'],
  ['2', '0', '1', '4'],
];

const DEFAULT_MATRIX_B = [
  ['1', '0', '2', '0'],
  ['0', '2', '1', '0'],
  ['1', '0', '1', '1'],
  ['0', '1', '0', '2'],
];

function formatMatrixCell(v: number): string {
  if (Math.abs(v) < 1e-10) return '0';
  return Number(v.toPrecision(6)).toString();
}

export default function AdvancedFunctionsWorkbench({
  angleMode,
  onChangeAngleMode,
  onLogAdvanced,
  onSendToCalculator,
  onOpenMultipleInGrapher,
}: AdvancedFunctionsWorkbenchProps) {
  const [subMode, setSubMode] = useState<AdvancedSubMode>('calculus');
  const [showSteps, setShowSteps] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Calculus State
  const [calcExpr, setCalcExpr] = useState('x^3 - 3*x + 2');
  const [calcX0, setCalcX0] = useState('2');
  const [calcA, setCalcA] = useState('0');
  const [calcB, setCalcB] = useState('2');
  const [taylorOrder, setTaylorOrder] = useState<number>(4);

  // Complex State
  const [a1, setA1] = useState('3');
  const [b1, setB1] = useState('4');
  const [a2, setA2] = useState('1');
  const [b2, setB2] = useState('-2');
  const [complexOp, setComplexOp] = useState<ComplexOp>('mul');
  const [powerN, setPowerN] = useState('3');

  // Matrix State
  const [matSize, setMatSize] = useState<MatrixSize>(3);
  const [matA, setMatA] = useState<string[][]>(DEFAULT_MATRIX_A);
  const [matB, setMatB] = useState<string[][]>(DEFAULT_MATRIX_B);
  const [matOp, setMatOp] = useState<MatrixBinaryOp>('mul');

  // Statistics State
  const [statsX, setStatsX] = useState('1, 2, 3, 4, 5, 6, 7, 8');
  const [statsY, setStatsY] = useState('2.1, 3.9, 6.2, 8.1, 9.8, 12.2, 13.9, 16.3');

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
    } catch {
      // ignore
    }
  };

  // Computations
  const calculusResult = useMemo(() => {
    const x0 = Number(calcX0);
    const a = Number(calcA);
    const b = Number(calcB);
    if (!Number.isFinite(x0) || !Number.isFinite(a) || !Number.isFinite(b)) {
      return {
        fx0: null,
        df1: null,
        df2: null,
        tangentExpr: null,
        integral: null,
        taylorExpr: null,
        taylorTerms: [],
        steps: [],
        error: 'Enter valid numeric values for x₀, a, and b',
      };
    }
    return analyzeCalculus({
      expr: calcExpr,
      x0,
      a,
      b,
      taylorOrder,
      angleMode,
    });
  }, [calcExpr, calcX0, calcA, calcB, taylorOrder, angleMode]);

  const complexResult = useMemo(() => {
    const n1r = Number(a1);
    const n1i = Number(b1);
    const n2r = Number(a2);
    const n2i = Number(b2);
    const pn = Number(powerN);
    if (
      !Number.isFinite(n1r) ||
      !Number.isFinite(n1i) ||
      !Number.isFinite(n2r) ||
      !Number.isFinite(n2i) ||
      !Number.isFinite(pn)
    ) {
      return {
        re: 0,
        im: 0,
        formattedRect: '—',
        modulus: 0,
        argRad: 0,
        argDeg: 0,
        conjugateRect: '—',
        steps: [],
        error: 'Enter valid real and imaginary numbers',
      };
    }
    return analyzeComplex({
      a1: n1r,
      b1: n1i,
      a2: n2r,
      b2: n2i,
      op: complexOp,
      powerN: pn,
    });
  }, [a1, b1, a2, b2, complexOp, powerN]);

  const matrixResult = useMemo(() => {
    const numA = matA.slice(0, matSize).map((row) =>
      row.slice(0, matSize).map((cell) => {
        const v = Number(cell);
        return Number.isFinite(v) ? v : 0;
      })
    );
    const numB = matB.slice(0, matSize).map((row) =>
      row.slice(0, matSize).map((cell) => {
        const v = Number(cell);
        return Number.isFinite(v) ? v : 0;
      })
    );
    return analyzeMatrices({
      size: matSize,
      matrixA: numA,
      matrixB: numB,
      binaryOp: matOp,
    });
  }, [matSize, matA, matB, matOp]);

  const statsResult = useMemo(
    () => analyzeStatistics({ xInput: statsX, yInput: statsY }),
    [statsX, statsY]
  );

  const handleLogCurrent = () => {
    if (subMode === 'calculus' && !calculusResult.error) {
      const dfText = calculusResult.df1 !== null ? formatForInput(calculusResult.df1) : '—';
      const intText = calculusResult.integral !== null ? formatForInput(calculusResult.integral) : '—';
      onLogAdvanced({
        subMode: 'calculus',
        expressionDisplay: `f(x)=${calcExpr} · x₀=${calcX0} · [${calcA}, ${calcB}]`,
        resultSummary: `f'=${dfText} · ∫=${intText}`,
        numericValue: calculusResult.integral ?? calculusResult.df1 ?? undefined,
      });
    } else if (subMode === 'complex' && !complexResult.error) {
      const activeMeta = COMPLEX_OPS.find((o) => o.id === complexOp);
      onLogAdvanced({
        subMode: 'complex',
        expressionDisplay: `${activeMeta?.label ?? complexOp}: (${a1}+${b1}i)`,
        resultSummary: `${complexResult.formattedRect} (|z|=${formatForInput(complexResult.modulus)})`,
        numericValue: complexResult.modulus,
      });
    } else if (subMode === 'matrix') {
      onLogAdvanced({
        subMode: 'matrix',
        expressionDisplay: `${matSize}×${matSize} Matrix A${matOp !== 'none' ? ` (${matOp.toUpperCase()} B)` : ''}`,
        resultSummary: `det=${formatForInput(matrixResult.determinant)} · tr=${formatForInput(matrixResult.trace)} · rank=${matrixResult.rank}`,
        numericValue: matrixResult.determinant,
      });
    } else if (subMode === 'statistics' && !statsResult.error) {
      onLogAdvanced({
        subMode: 'statistics',
        expressionDisplay: `Dataset (n=${statsResult.count})`,
        resultSummary: statsResult.regression
          ? `μ=${formatForInput(statsResult.mean)} · y=${statsResult.regression.equationExpr}`
          : `μ=${formatForInput(statsResult.mean)} · s=${formatForInput(statsResult.sampleStdDev)}`,
        numericValue: statsResult.mean,
      });
    }
  };

  const activeSteps =
    subMode === 'calculus'
      ? calculusResult.steps
      : subMode === 'complex'
      ? complexResult.steps
      : subMode === 'matrix'
      ? matrixResult.steps
      : statsResult.steps;

  return (
    <section
      aria-label="Advanced Functions Workbench"
      className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
    >
      {/* Top Mode Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Advanced mathematical modules"
          className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 overflow-x-auto no-scrollbar max-w-full"
        >
          {(
            [
              { id: 'calculus', label: 'Calculus', Icon: Activity },
              { id: 'complex', label: 'Complex', Icon: Orbit },
              { id: 'matrix', label: 'Matrices', Icon: Grid },
              { id: 'statistics', label: 'Statistics', Icon: BarChart3 },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              data-ui-only="true"
              role="tab"
              aria-selected={subMode === id}
              onClick={() => setSubMode(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                subMode === id
                  ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {subMode === 'calculus' && (
            <div
              role="group"
              aria-label="Angle unit"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800"
            >
              {(['DEG', 'RAD', 'GRAD'] as AngleMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangeAngleMode(mode)}
                  className={`px-2.5 sm:px-2 py-1 min-h-[44px] sm:min-h-0 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    angleMode === mode
                      ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>
          )}

          <button
            type="button"
            data-ui-only="true"
            onClick={() => setShowSteps((s) => !s)}
            aria-pressed={showSteps}
            className={`inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showSteps
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500/50 text-amber-800 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Steps</span>
          </button>

          <button
            type="button"
            onClick={handleLogCurrent}
            className="inline-flex items-center gap-1 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log to Tape</span>
          </button>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* MODULE 1: CALCULUS LAB                                               */}
      {/* ==================================================================== */}
      {subMode === 'calculus' && (
        <div className="space-y-4">
          <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
            {CALCULUS_PRESETS.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setCalcExpr(preset.expr);
                  setCalcX0(preset.x0);
                  setCalcA(preset.a);
                  setCalcB(preset.b);
                }}
                className="px-2.5 py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
              >
                {preset.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 space-y-1">
              <label
                htmlFor="calc-fx"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Function f(x)
              </label>
              <input
                id="calc-fx"
                type="text"
                value={calcExpr}
                onChange={(e) => setCalcExpr(e.target.value)}
                spellCheck={false}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label
                htmlFor="calc-x0"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Point x₀
              </label>
              <input
                id="calc-x0"
                type="number"
                step="any"
                value={calcX0}
                onChange={(e) => setCalcX0(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono tabular-nums bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label
                htmlFor="calc-a"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Integral a
              </label>
              <input
                id="calc-a"
                type="number"
                step="any"
                value={calcA}
                onChange={(e) => setCalcA(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono tabular-nums bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>

            <div className="md:col-span-2 space-y-1">
              <label
                htmlFor="calc-b"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Integral b
              </label>
              <input
                id="calc-b"
                type="number"
                step="any"
                value={calcB}
                onChange={(e) => setCalcB(e.target.value)}
                className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono tabular-nums bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>
          </div>

          {calculusResult.error ? (
            <p role="alert" className="text-sm font-mono text-rose-600 dark:text-rose-400">
              {calculusResult.error}
            </p>
          ) : (
            <>
              {/* Key Numerical Readouts */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
                {[
                  {
                    key: 'fx0',
                    label: `Value f(${calcX0})`,
                    val: calculusResult.fx0,
                  },
                  {
                    key: 'df1',
                    label: `1st Derivative f'(${calcX0})`,
                    val: calculusResult.df1,
                  },
                  {
                    key: 'df2',
                    label: `2nd Derivative f''(${calcX0})`,
                    val: calculusResult.df2,
                  },
                  {
                    key: 'int',
                    label: `Definite Integral [${calcA}, ${calcB}]`,
                    val: calculusResult.integral,
                  },
                ].map((metric) => {
                  const formatted = metric.val !== null ? formatForInput(metric.val) : 'Undefined';
                  return (
                    <div
                      key={metric.key}
                      className="p-3 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate">
                          {metric.label}
                        </span>
                        {metric.val !== null && (
                          <button
                            type="button"
                            onClick={() => onSendToCalculator(metric.val!)}
                            title="Send to Scientific Calculator"
                            className="min-h-[36px] sm:min-h-0 px-2 sm:px-0 text-xs sm:text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
                          >
                            Use
                          </button>
                        )}
                      </div>
                      <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-50 truncate">
                        {formatted}
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Tangent & Taylor Series Strip */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                      Tangent Line at x₀ = {calcX0}
                    </span>
                    {calculusResult.tangentExpr && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMultipleInGrapher([calcExpr, calculusResult.tangentExpr!])
                        }
                        className="inline-flex items-center gap-1 min-h-[36px] sm:min-h-0 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        <LineChart className="w-3.5 h-3.5" />
                        <span>Plot f & Tangent</span>
                      </button>
                    )}
                  </div>
                  <p className="font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100 break-all">
                    y = {calculusResult.tangentExpr ?? 'Unavailable'}
                  </p>
                </div>

                <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Taylor Polynomial
                      </span>
                      <select
                        aria-label="Taylor polynomial degree"
                        value={taylorOrder}
                        onChange={(e) => setTaylorOrder(Number(e.target.value))}
                        className="px-2 py-1 min-h-[40px] sm:min-h-0 text-base sm:text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-700 dark:text-slate-200"
                      >
                        {[1, 2, 3, 4, 5, 6].map((deg) => (
                          <option key={deg} value={deg}>
                            Order {deg}
                          </option>
                        ))}
                      </select>
                    </div>
                    {calculusResult.taylorExpr && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenMultipleInGrapher([calcExpr, calculusResult.taylorExpr!])
                        }
                        className="inline-flex items-center gap-1 min-h-[36px] sm:min-h-0 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
                      >
                        <LineChart className="w-3.5 h-3.5" />
                        <span>Plot f & Taylor</span>
                      </button>
                    )}
                  </div>
                  <p className="font-mono tabular-nums text-sm text-slate-900 dark:text-slate-100 break-all">
                    P(x) = {calculusResult.taylorExpr ?? 'Unavailable'}
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODULE 2: COMPLEX NUMBERS                                            */}
      {/* ==================================================================== */}
      {subMode === 'complex' && (
        <div className="space-y-4">
          {/* Operation Picker */}
          <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
            {COMPLEX_OPS.map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setComplexOp(op.id)}
                className={`px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-mono font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                  complexOp === op.id
                    ? 'bg-amber-600 border-amber-600 text-white'
                    : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-amber-500'
                }`}
              >
                {op.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {/* Operand z1 */}
            <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Primary Complex Number z₁ = a₁ + b₁i
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="cx-a1" className="block text-[11px] text-slate-500 mb-1">
                    Real (a₁)
                  </label>
                  <input
                    id="cx-a1"
                    type="number"
                    step="any"
                    value={a1}
                    onChange={(e) => setA1(e.target.value)}
                    className="w-full px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                  />
                </div>
                <div>
                  <label htmlFor="cx-b1" className="block text-[11px] text-slate-500 mb-1">
                    Imaginary (b₁)
                  </label>
                  <input
                    id="cx-b1"
                    type="number"
                    step="any"
                    value={b1}
                    onChange={(e) => setB1(e.target.value)}
                    className="w-full px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            </div>

            {/* Operand z2 or Power n */}
            {COMPLEX_OPS.find((o) => o.id === complexOp)?.binary ? (
              <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
                <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Second Complex Number z₂ = a₂ + b₂i
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label htmlFor="cx-a2" className="block text-[11px] text-slate-500 mb-1">
                      Real (a₂)
                    </label>
                    <input
                      id="cx-a2"
                      type="number"
                      step="any"
                      value={a2}
                      onChange={(e) => setA2(e.target.value)}
                      className="w-full px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div>
                    <label htmlFor="cx-b2" className="block text-[11px] text-slate-500 mb-1">
                      Imaginary (b₂)
                    </label>
                    <input
                      id="cx-b2"
                      type="number"
                      step="any"
                      value={b2}
                      onChange={(e) => setB2(e.target.value)}
                      className="w-full px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                    />
                  </div>
                </div>
              </div>
            ) : complexOp === 'pow' ? (
              <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
                <label
                  htmlFor="cx-pow-n"
                  className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  Exponent n (De Moivre z₁ⁿ)
                </label>
                <input
                  id="cx-pow-n"
                  type="number"
                  step="any"
                  value={powerN}
                  onChange={(e) => setPowerN(e.target.value)}
                  className="w-full px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-base sm:text-sm font-mono tabular-nums bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100"
                />
              </div>
            ) : (
              <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col justify-center">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Unary Complex Transform
                </span>
                <span className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Evaluates analytic principal branch on z₁ = {a1} + {b1}i.
                </span>
              </div>
            )}
          </div>

          {complexResult.error ? (
            <p role="alert" className="text-sm font-mono text-rose-600 dark:text-rose-400">
              {complexResult.error}
            </p>
          ) : (
            <div className="p-4 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                    Rectangular Form (a + bi)
                  </span>
                  <p className="font-mono tabular-nums text-2xl sm:text-3xl font-semibold text-slate-900 dark:text-slate-50 break-words">
                    {complexResult.formattedRect}
                  </p>
                </div>
                <button
                  type="button"
                  data-ui-only="true"
                  onClick={() => copyValue('cx', complexResult.formattedRect)}
                  className="inline-flex items-center gap-1 px-3 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-amber-500"
                >
                  {copiedKey === 'cx' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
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

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-200/80 dark:border-slate-800/80 text-xs font-mono tabular-nums">
                <div>
                  <span className="block text-[11px] text-slate-500">Modulus |z|</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatForInput(complexResult.modulus)}
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Argument (DEG)</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatForInput(complexResult.argDeg)}°
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Argument (RAD)</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {formatForInput(complexResult.argRad)} rad
                  </span>
                </div>
                <div>
                  <span className="block text-[11px] text-slate-500">Conjugate z̄</span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {complexResult.conjugateRect}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODULE 3: MATRICES & LINEAR ALGEBRA                                  */}
      {/* ==================================================================== */}
      {subMode === 'matrix' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 max-w-full">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                Dimension
              </span>
              <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 max-w-full overflow-x-auto no-scrollbar">
                {([2, 3, 4] as MatrixSize[]).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setMatSize(sz)}
                    className={`px-2.5 py-1 min-h-[44px] sm:min-h-0 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      matSize === sz
                        ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {sz}×{sz}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 max-w-full">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 shrink-0">
                Binary Op
              </span>
              <div className="inline-flex p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 max-w-full overflow-x-auto no-scrollbar">
                {(
                  [
                    { id: 'none', label: 'A Only' },
                    { id: 'add', label: 'A + B' },
                    { id: 'sub', label: 'A − B' },
                    { id: 'mul', label: 'A · B' },
                  ] as const
                ).map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => setMatOp(op.id)}
                    className={`px-2.5 py-1 min-h-[44px] sm:min-h-0 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      matOp === op.id
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Matrix Input Grids */}
          <div className={`grid grid-cols-1 ${matOp !== 'none' ? 'md:grid-cols-2' : ''} gap-4`}>
            <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Matrix A ({matSize}×{matSize})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setMatA(
                      Array.from({ length: 4 }, (_, r) =>
                        Array.from({ length: 4 }, (_, c) => (r === c ? '1' : '0'))
                      )
                    )
                  }
                  className="min-h-[36px] sm:min-h-0 px-2 sm:px-0 text-xs sm:text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:underline"
                >
                  Identity I
                </button>
              </div>
              <div
                className="grid gap-1.5"
                style={{ gridTemplateColumns: `repeat(${matSize}, minmax(0, 1fr))` }}
              >
                {Array.from({ length: matSize }).map((_, r) =>
                  Array.from({ length: matSize }).map((__, c) => (
                    <input
                      key={`a-${r}-${c}`}
                      type="number"
                      step="any"
                      aria-label={`Matrix A row ${r + 1} column ${c + 1}`}
                      value={matA[r][c]}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMatA((prev) =>
                          prev.map((row, ri) =>
                            ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row
                          )
                        );
                      }}
                      className="w-full min-h-[44px] sm:min-h-0 px-1 sm:px-2 py-1.5 text-center font-mono tabular-nums text-base sm:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                    />
                  ))
                )}
              </div>
            </div>

            {matOp !== 'none' && (
              <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2 min-w-0">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    Matrix B ({matSize}×{matSize})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setMatB(
                        Array.from({ length: 4 }, (_, r) =>
                          Array.from({ length: 4 }, (_, c) => (r === c ? '1' : '0'))
                        )
                      )
                    }
                    className="min-h-[36px] sm:min-h-0 px-2 sm:px-0 text-xs sm:text-[11px] font-medium text-amber-600 dark:text-amber-400 hover:underline"
                  >
                    Identity I
                  </button>
                </div>
                <div
                  className="grid gap-1.5"
                  style={{ gridTemplateColumns: `repeat(${matSize}, minmax(0, 1fr))` }}
                >
                  {Array.from({ length: matSize }).map((_, r) =>
                    Array.from({ length: matSize }).map((__, c) => (
                      <input
                        key={`b-${r}-${c}`}
                        type="number"
                        step="any"
                        aria-label={`Matrix B row ${r + 1} column ${c + 1}`}
                        value={matB[r][c]}
                        onChange={(e) => {
                          const val = e.target.value;
                          setMatB((prev) =>
                            prev.map((row, ri) =>
                              ri === r ? row.map((cell, ci) => (ci === c ? val : cell)) : row
                            )
                          );
                        }}
                        className="w-full min-h-[44px] sm:min-h-0 px-1 sm:px-2 py-1.5 text-center font-mono tabular-nums text-base sm:text-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
                      />
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Scalar Invariants */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg">
              <span className="block text-[11px] text-slate-500">Determinant det(A)</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                {formatForInput(matrixResult.determinant)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg">
              <span className="block text-[11px] text-slate-500">Trace tr(A)</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                {formatForInput(matrixResult.trace)}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg">
              <span className="block text-[11px] text-slate-500">Matrix Rank</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                {matrixResult.rank} / {matSize}
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg">
              <span className="block text-[11px] text-slate-500">Frobenius Norm ||A||</span>
              <span className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100">
                {formatForInput(matrixResult.frobeniusNorm)}
              </span>
            </div>
          </div>

          {/* Eigenvalues */}
          <div className="p-3 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              Eigenvalues λ
            </span>
            <span className="font-mono tabular-nums text-sm font-semibold text-amber-700 dark:text-amber-400 break-words">
              {matrixResult.eigenvalues.join('  ·  ')}
            </span>
          </div>

          {/* Derived Matrix Readouts (Inverse, RREF, Binary Result) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2 min-w-0">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Inverse Matrix A⁻¹
              </span>
              {matrixResult.inverse ? (
                <div
                  className="grid gap-1 text-center font-mono tabular-nums text-xs"
                  style={{ gridTemplateColumns: `repeat(${matSize}, minmax(0, 1fr))` }}
                >
                  {matrixResult.inverse.flatMap((row, r) =>
                    row.map((val, c) => (
                      <div
                        key={`inv-${r}-${c}`}
                        className="py-1.5 px-1 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded text-slate-900 dark:text-slate-100 truncate"
                      >
                        {formatMatrixCell(val)}
                      </div>
                    ))
                  )}
                </div>
              ) : (
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  Matrix is singular (det = 0); inverse does not exist.
                </p>
              )}
            </div>

            <div className="p-3.5 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2 min-w-0">
              <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
                {matrixResult.binaryResult
                  ? `Result: ${matOp === 'add' ? 'A + B' : matOp === 'sub' ? 'A − B' : 'A · B'}`
                  : 'Row-Reduced Echelon Form (RREF)'}
              </span>
              <div
                className="grid gap-1 text-center font-mono tabular-nums text-xs"
                style={{ gridTemplateColumns: `repeat(${matSize}, minmax(0, 1fr))` }}
              >
                {(matrixResult.binaryResult ?? matrixResult.rref).flatMap((row, r) =>
                  row.map((val, c) => (
                    <div
                      key={`res-${r}-${c}`}
                      className="py-1.5 px-1 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded text-slate-900 dark:text-slate-100 truncate"
                    >
                      {formatMatrixCell(val)}
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* MODULE 4: STATISTICS & LINEAR REGRESSION                             */}
      {/* ==================================================================== */}
      {subMode === 'statistics' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label
                htmlFor="stats-x"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Dataset X (comma or space separated)
              </label>
              <textarea
                id="stats-x"
                rows={3}
                value={statsX}
                onChange={(e) => setStatsX(e.target.value)}
                spellCheck={false}
                className="w-full p-2.5 text-base sm:text-sm font-mono tabular-nums bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="stats-y"
                className="block text-xs font-medium text-slate-600 dark:text-slate-400"
              >
                Paired Dataset Y (optional, for OLS regression)
              </label>
              <textarea
                id="stats-y"
                rows={3}
                value={statsY}
                onChange={(e) => setStatsY(e.target.value)}
                placeholder="Leave empty for univariate stats only"
                spellCheck={false}
                className="w-full p-2.5 text-base sm:text-sm font-mono tabular-nums bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
              />
            </div>
          </div>

          {statsResult.error ? (
            <p role="alert" className="text-sm font-mono text-rose-600 dark:text-rose-400">
              {statsResult.error}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Mean (x̄)', val: formatForInput(statsResult.mean) },
                  { label: 'Median', val: formatForInput(statsResult.median) },
                  { label: 'Sample Std Dev (s)', val: formatForInput(statsResult.sampleStdDev) },
                  { label: 'Pop Std Dev (σ)', val: formatForInput(statsResult.popStdDev) },
                  { label: 'Sample Variance (s²)', val: formatForInput(statsResult.sampleVariance) },
                  { label: 'Quartiles Q₁ / Q₃', val: `${formatForInput(statsResult.q1)} / ${formatForInput(statsResult.q3)}` },
                  { label: 'IQR · Range', val: `${formatForInput(statsResult.iqr)} · ${formatForInput(statsResult.range)}` },
                  {
                    label: `Count (n=${statsResult.count}) Sum`,
                    val: formatForInput(statsResult.sum),
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="p-3 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg"
                  >
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-slate-100 truncate block mt-0.5">
                      {item.val}
                    </span>
                  </div>
                ))}
              </div>

              {statsResult.regression && (
                <div className="p-4 bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Sigma className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                        Linear Regression Line
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onOpenMultipleInGrapher([statsResult.regression!.equationExpr])
                      }
                      className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 text-xs font-medium text-amber-600 dark:text-amber-400 hover:underline whitespace-nowrap shrink-0"
                    >
                      <LineChart className="w-3.5 h-3.5" />
                      <span>Plot Line in Grapher</span>
                    </button>
                  </div>
                  <p className="font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-50">
                    y = {statsResult.regression.equationExpr}
                  </p>
                  <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                    <span>r = {formatForInput(statsResult.regression.r)}</span>
                    <span>R² = {formatForInput(statsResult.regression.rSquared)}</span>
                    <span>RMSE = {formatForInput(statsResult.regression.rmse)}</span>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* Step-by-Step Trace */}
      {showSteps && activeSteps.length > 0 && (
        <StepByStepPanel
          title={`Step-by-Step ${
            subMode === 'calculus'
              ? 'Calculus Analysis'
              : subMode === 'complex'
              ? 'Complex Algebra'
              : subMode === 'matrix'
              ? 'Matrix Reduction'
              : 'Statistical Summary'
          }`}
          steps={activeSteps}
        />
      )}
    </section>
  );
}
