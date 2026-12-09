'use client';

import React, { useMemo, useState } from 'react';
import {
  Copy,
  Check,
  BookmarkPlus,
  LineChart,
  Calculator,
} from 'lucide-react';
import {
  formatComplex,
  solveQuadratic,
} from '@/lib/quadratic';
import { cleanFloat, formatForInput } from '@/lib/math-engine';
import StepByStepPanel from './StepByStepPanel';

export interface QuadraticState {
  a: string;
  b: string;
  c: string;
}

interface QuadraticSolverProps {
  state: QuadraticState;
  onChangeState: (next: QuadraticState) => void;
  onLogQuadratic: (payload: {
    a: number;
    b: number;
    c: number;
    equationDisplay: string;
    rootsSummary: string;
    natureLabel: string;
  }) => void;
  onOpenInGrapher: (expression: string) => void;
  onSendToCalculator: (value: number) => void;
}

const PRESETS: Array<{ label: string; a: string; b: string; c: string }> = [
  { label: 'Two Real Roots', a: '1', b: '-5', c: '6' },
  { label: 'Double Root', a: '1', b: '-4', c: '4' },
  { label: 'Complex Roots', a: '1', b: '2', c: '5' },
  { label: 'Inverted Parabola', a: '-2', b: '4', c: '6' },
];

const MINI_W = 420;
const MINI_H = 260;

export default function QuadraticSolver({
  state,
  onChangeState,
  onLogQuadratic,
  onOpenInGrapher,
  onSendToCalculator,
}: QuadraticSolverProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);
  const [hoverX, setHoverX] = useState<number | null>(null);

  const parsed = useMemo(() => {
    const parseNum = (s: string) => {
      const t = s.trim();
      if (!t || t === '-' || t === '.') return NaN;
      return Number(t);
    };
    const a = parseNum(state.a);
    const b = parseNum(state.b);
    const c = parseNum(state.c);
    if (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(c)) {
      return null;
    }
    return solveQuadratic(a, b, c);
  }, [state.a, state.b, state.c]);

  // Auto-framed parabola SVG bounds around vertex & roots
  const plotFrame = useMemo(() => {
    if (!parsed) {
      return { xMin: -6, xMax: 6, yMin: -6, yMax: 6 };
    }
    const cx = parsed.vertex ? parsed.vertex.h : 0;
    const cy = parsed.vertex ? parsed.vertex.k : parsed.yIntercept;
    const spanX =
      parsed.realRoots.length === 2
        ? Math.max(4, Math.abs(parsed.realRoots[0] - parsed.realRoots[1]) * 1.4)
        : 6;
    const xMin = cx - spanX;
    const xMax = cx + spanX;

    // Sample y range inside [xMin, xMax]
    const yLeft = parsed.a * xMin * xMin + parsed.b * xMin + parsed.c;
    const yRight = parsed.a * xMax * xMax + parsed.b * xMax + parsed.c;
    const yVals = [yLeft, yRight, cy, 0, parsed.yIntercept];
    let yMin = Math.min(...yVals);
    let yMax = Math.max(...yVals);
    const yPad = Math.max(2, (yMax - yMin) * 0.18);
    yMin -= yPad;
    yMax += yPad;
    if (yMax - yMin < 4) {
      const mid = (yMin + yMax) / 2;
      yMin = mid - 3;
      yMax = mid + 3;
    }
    return { xMin, xMax, yMin, yMax };
  }, [parsed]);

  const toSvgX = (x: number) =>
    ((x - plotFrame.xMin) / (plotFrame.xMax - plotFrame.xMin)) * MINI_W;
  const toSvgY = (y: number) =>
    ((plotFrame.yMax - y) / (plotFrame.yMax - plotFrame.yMin)) * MINI_H;

  const parabolaPath = useMemo(() => {
    if (!parsed) return '';
    const steps = 140;
    const dx = (plotFrame.xMax - plotFrame.xMin) / steps;
    const pts: string[] = [];
    for (let i = 0; i <= steps; i++) {
      const x = plotFrame.xMin + i * dx;
      const y = parsed.a * x * x + parsed.b * x + parsed.c;
      const sx = toSvgX(x);
      const sy = toSvgY(y);
      pts.push(`${i === 0 ? 'M' : 'L'}${sx.toFixed(1)},${sy.toFixed(1)}`);
    }
    return pts.join(' ');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsed, plotFrame]);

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
    if (!parsed) return;
    onLogQuadratic({
      a: parsed.a,
      b: parsed.b,
      c: parsed.c,
      equationDisplay: parsed.equationDisplay,
      rootsSummary: parsed.rootsSummary,
      natureLabel: parsed.natureLabel,
    });
    setLogged(true);
    setTimeout(() => setLogged(false), 1500);
  };

  const handleGraphEquation = () => {
    if (!parsed) return;
    const expr = `${formatForInput(parsed.a)}*x^2 + (${formatForInput(parsed.b)})*x + (${formatForInput(parsed.c)})`;
    onOpenInGrapher(expr);
  };

  const originX = toSvgX(0);
  const originY = toSvgY(0);

  return (
    <section
      aria-label="Quadratic Equation Solver"
      className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-5"
    >
      {/* Presets & Equation Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => onChangeState({ a: p.a, b: p.b, c: p.c })}
              className="px-2.5 py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
            >
              {p.label}
            </button>
          ))}
        </div>

        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Standard Form: ax² + bx + c = 0
        </span>
      </div>

      {/* Coefficient Inputs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {(
          [
            { key: 'a', label: 'Coefficient a (x²)', placeholder: '1' },
            { key: 'b', label: 'Coefficient b (x)', placeholder: '-5' },
            { key: 'c', label: 'Constant c', placeholder: '6' },
          ] as const
        ).map((field) => (
          <div
            key={field.key}
            className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 focus-within:border-amber-500"
          >
            <label
              htmlFor={`quad-${field.key}`}
              className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
            >
              {field.label}
            </label>
            <input
              id={`quad-${field.key}`}
              type="text"
              inputMode="decimal"
              value={state[field.key]}
              onChange={(e) =>
                onChangeState({ ...state, [field.key]: e.target.value })
              }
              placeholder={field.placeholder}
              className="w-full bg-transparent font-mono tabular-nums text-xl font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>
        ))}
      </div>

      {!parsed ? (
        <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Enter valid numeric coefficients for a, b, and c
          </p>
        </div>
      ) : (
        <>
          {/* Formatted Equation & Classification Banner */}
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span className="text-amber-700 dark:text-amber-400 font-medium">
                  {parsed.natureLabel}
                </span>
                {parsed.discriminant !== null && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Δ = {formatForInput(parsed.discriminant)}</span>
                  </>
                )}
              </div>
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 break-words">
                {parsed.equationDisplay}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleGraphEquation}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                <LineChart className="w-3.5 h-3.5" />
                <span>Open in Grapher</span>
              </button>

              <button
                type="button"
                onClick={handleLog}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
              >
                {logged ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Logged</span>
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

          {/* Solution Readout + Inline Parabola Graph */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
            {/* Roots & Properties */}
            <div className="space-y-3 flex flex-col justify-between">
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-3">
                <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Roots (Solutions)
                </p>

                {parsed.realRoots.length > 0 ? (
                  <div className="space-y-2">
                    {parsed.realRoots.map((root, idx) => {
                      const rootStr = formatForInput(root);
                      const label =
                        parsed.realRoots.length === 1
                          ? parsed.nature === 'double-real'
                            ? 'x₁,₂'
                            : 'x'
                          : `x${idx + 1}`;
                      return (
                        <div
                          key={label}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-md bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800"
                        >
                          <div className="font-mono tabular-nums text-lg font-semibold text-amber-700 dark:text-amber-400 min-w-0 break-all">
                            <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">
                              {label} =
                            </span>
                            {rootStr}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => onSendToCalculator(root)}
                              title="Use root in Calculator"
                              aria-label={`Use ${label} in Calculator`}
                              className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded text-slate-500 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <Calculator className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              data-ui-only="true"
                              onClick={() => handleCopy(label, rootStr)}
                              title="Copy root"
                              aria-label={`Copy ${label} root`}
                              className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              {copiedKey === label ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : parsed.complexRoots.length > 0 ? (
                  <div className="space-y-2">
                    {parsed.complexRoots.map((cr, idx) => {
                      const str = formatComplex(cr.real, cr.imag);
                      const label = `x${idx + 1}`;
                      return (
                        <div
                          key={label}
                          className="flex items-center justify-between gap-2 p-2.5 rounded-md bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800"
                        >
                          <div className="font-mono tabular-nums text-base sm:text-lg font-semibold text-amber-700 dark:text-amber-400 min-w-0 break-all">
                            <span className="text-xs text-slate-500 dark:text-slate-400 mr-2">
                              {label} =
                            </span>
                            {str}
                          </div>
                          <button
                            type="button"
                            data-ui-only="true"
                            onClick={() => handleCopy(label, str)}
                            title="Copy complex root"
                            aria-label={`Copy ${label} complex root`}
                            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
                          >
                            {copiedKey === label ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="font-mono text-sm font-medium text-slate-800 dark:text-slate-200">
                    {parsed.rootsSummary}
                  </p>
                )}
              </div>

              {/* Parabola Properties */}
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-2 text-xs font-mono tabular-nums">
                <p className="font-sans text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Parabola & Algebraic Forms
                </p>
                <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Vertex ({parsed.vertex?.extremum ?? '—'})
                    </span>
                    <span className="text-slate-900 dark:text-slate-100 font-medium">
                      {parsed.vertex
                        ? `(${formatForInput(parsed.vertex.h)}, ${formatForInput(parsed.vertex.k)})`
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Axis of Symmetry
                    </span>
                    <span className="text-slate-900 dark:text-slate-100 font-medium">
                      {parsed.axisOfSymmetry !== null
                        ? `x = ${formatForInput(parsed.axisOfSymmetry)}`
                        : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Y-Intercept
                    </span>
                    <span className="text-slate-900 dark:text-slate-100 font-medium">
                      (0, {formatForInput(parsed.yIntercept)})
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 dark:text-slate-400 block">
                      Vertex Form
                    </span>
                    <span className="text-slate-900 dark:text-slate-100 font-medium truncate block">
                      {parsed.vertexForm ?? '—'}
                    </span>
                  </div>
                </div>
                {parsed.factoredForm && (
                  <div className="pt-1 border-t border-slate-200/80 dark:border-slate-800/80">
                    <span className="text-slate-500 dark:text-slate-400 mr-2">
                      Factored Form:
                    </span>
                    <span className="text-slate-900 dark:text-slate-100 font-medium">
                      {parsed.factoredForm} = 0
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Inline Interactive Parabola Preview */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFBFD] dark:bg-[#090C12] flex flex-col overflow-hidden">
              <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                <span>y = f(x)</span>
                <span>
                  {hoverX !== null
                    ? `(${cleanFloat(hoverX).toFixed(2)}, ${cleanFloat(parsed.a * hoverX * hoverX + parsed.b * hoverX + parsed.c).toFixed(2)})`
                    : 'Tap/hover curve to probe'}
                </span>
              </div>
              <svg
                viewBox={`0 0 ${MINI_W} ${MINI_H}`}
                onPointerDown={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = (e.clientX - rect.left) / rect.width;
                  setHoverX(
                    plotFrame.xMin + relX * (plotFrame.xMax - plotFrame.xMin)
                  );
                }}
                onPointerMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const relX = (e.clientX - rect.left) / rect.width;
                  setHoverX(
                    plotFrame.xMin + relX * (plotFrame.xMax - plotFrame.xMin)
                  );
                }}
                onPointerLeave={() => setHoverX(null)}
                className="w-full aspect-[420/260] block cursor-crosshair touch-none"
                role="img"
                aria-label="Parabola plot of quadratic equation"
              >
                {/* Axes */}
                {originX >= 0 && originX <= MINI_W && (
                  <line
                    x1={originX}
                    y1={0}
                    x2={originX}
                    y2={MINI_H}
                    className="stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth={1.2}
                  />
                )}
                {originY >= 0 && originY <= MINI_H && (
                  <line
                    x1={0}
                    y1={originY}
                    x2={MINI_W}
                    y2={originY}
                    className="stroke-slate-300 dark:stroke-slate-700"
                    strokeWidth={1.2}
                  />
                )}

                {/* Axis of symmetry */}
                {parsed.axisOfSymmetry !== null && (
                  <line
                    x1={toSvgX(parsed.axisOfSymmetry)}
                    y1={0}
                    x2={toSvgX(parsed.axisOfSymmetry)}
                    y2={MINI_H}
                    className="stroke-amber-500/40"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                  />
                )}

                {/* Curve */}
                <path
                  d={parabolaPath}
                  fill="none"
                  stroke="#D97706"
                  strokeWidth={2.2}
                />

                {/* Vertex marker */}
                {parsed.vertex && (
                  <circle
                    cx={toSvgX(parsed.vertex.h)}
                    cy={toSvgY(parsed.vertex.k)}
                    r={4}
                    fill="#2563EB"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                )}

                {/* Real root markers */}
                {parsed.realRoots.map((r, i) => (
                  <circle
                    key={`qroot-${i}`}
                    cx={toSvgX(r)}
                    cy={toSvgY(0)}
                    r={4.5}
                    fill="#FFFFFF"
                    stroke="#D97706"
                    strokeWidth={2}
                  />
                ))}

                {/* Hover marker */}
                {hoverX !== null && (
                  <circle
                    cx={toSvgX(hoverX)}
                    cy={toSvgY(
                      parsed.a * hoverX * hoverX + parsed.b * hoverX + parsed.c
                    )}
                    r={4}
                    fill="#D97706"
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                )}
              </svg>
            </div>
          </div>

          {/* Step-by-Step Algebraic Derivation */}
          <StepByStepPanel
            title="Step-by-Step Quadratic Derivation"
            steps={parsed.steps.map((step) => ({
              title: step.title.replace(/^\d+\.\s*/, ''),
              detail: step.detail,
            }))}
          />
        </>
      )}
    </section>
  );
}
