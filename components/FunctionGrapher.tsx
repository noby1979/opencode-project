'use client';

import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Plus,
  Trash2,
  Eye,
  EyeOff,
  BookmarkPlus,
  Check,
} from 'lucide-react';
import {
  cleanFloat,
  compileFunctionExpression,
  formatNumber,
} from '@/lib/math-engine';
import type { AngleMode } from '@/lib/types';
import { recordCalculatorOperation } from './VisitorCounter';

export interface PlotFunctionItem {
  id: string;
  expression: string;
  color: string;
  visible: boolean;
}

interface ViewportBounds {
  xMin: number;
  xMax: number;
  yMin: number;
  yMax: number;
}

interface FunctionGrapherProps {
  functions: PlotFunctionItem[];
  onChangeFunctions: (next: PlotFunctionItem[]) => void;
  angleMode: AngleMode;
  onChangeAngleMode: (mode: AngleMode) => void;
  ansValue: number;
  onLogPointEvaluation?: (payload: {
    expression: string;
    value: number;
    formatted: string;
  }) => void;
}

export const PLOT_COLORS = [
  '#D97706', // Calibrated Signal Amber
  '#2563EB', // Precision Cobalt
  '#059669', // Lab Emerald
  '#E11D48', // Telemetry Rose
];

const DEFAULT_BOUNDS: ViewportBounds = {
  xMin: -10,
  xMax: 10,
  yMin: -6,
  yMax: 6,
};

const PRESETS: Array<{ label: string; exprs: string[] }> = [
  { label: 'Parabola & Line', exprs: ['x^2 - 2x - 3', 'x - 1'] },
  { label: 'Trig Waves', exprs: ['sin(x)', 'cos(x)'] },
  { label: 'Damped Oscillation', exprs: ['exp(-0.2*x^2)*cos(4*x)'] },
  { label: 'Gaussian Bell', exprs: ['4*exp(-x^2/2)'] },
  { label: 'Reciprocal', exprs: ['2/x'] },
  { label: 'Log & Exp', exprs: ['ln(x)', 'exp(x/2)'] },
];

const SVG_W = 800;
const SVG_H = 460;

function niceTickStep(span: number, targetTicks = 8): number {
  if (!Number.isFinite(span) || span <= 0) return 1;
  const rough = span / targetTicks;
  const pow10 = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / pow10;
  let nice = 1;
  if (norm >= 5) nice = 5;
  else if (norm >= 2) nice = 2;
  else nice = 1;
  return nice * pow10;
}

function generateTicks(min: number, max: number, step: number): number[] {
  if (!Number.isFinite(step) || step <= 0) return [];
  const start = Math.ceil(min / step) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step * 1e-6 && ticks.length < 40; v += step) {
    const cleaned = Math.abs(v) < step * 1e-9 ? 0 : cleanFloat(v);
    ticks.push(cleaned);
  }
  return ticks;
}

function formatTickLabel(val: number): string {
  if (val === 0) return '0';
  const abs = Math.abs(val);
  if (abs >= 1e5 || abs < 1e-3) return val.toExponential(1);
  return Number(val.toPrecision(6)).toString();
}

export default function FunctionGrapher({
  functions,
  onChangeFunctions,
  angleMode,
  onChangeAngleMode,
  ansValue,
  onLogPointEvaluation,
}: FunctionGrapherProps) {
  const [bounds, setBounds] = useState<ViewportBounds>(DEFAULT_BOUNDS);
  const [activeInputId, setActiveInputId] = useState<string>(
    functions[0]?.id ?? 'f1'
  );
  const [hoverScreen, setHoverScreen] = useState<{
    svgX: number;
    svgY: number;
    mathX: number;
    mathY: number;
  } | null>(null);
  const [probeXInput, setProbeXInput] = useState('0');
  const [loggedProbe, setLoggedProbe] = useState(false);

  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{
    startClientX: number;
    startClientY: number;
    startBounds: ViewportBounds;
  } | null>(null);
  const activePointersRef = useRef<Map<number, { clientX: number; clientY: number }>>(
    new Map()
  );
  const pinchRef = useRef<{
    startDist: number;
    startBounds: ViewportBounds;
    centerX: number;
    centerY: number;
  } | null>(null);

  const compiledFunctions = useMemo(() => {
    return functions.map((fn) => ({
      ...fn,
      compiled: compileFunctionExpression(fn.expression, angleMode, ansValue),
    }));
  }, [functions, angleMode, ansValue]);

  const toSvgX = useCallback(
    (x: number) => ((x - bounds.xMin) / (bounds.xMax - bounds.xMin)) * SVG_W,
    [bounds.xMin, bounds.xMax]
  );

  const toSvgY = useCallback(
    (y: number) => ((bounds.yMax - y) / (bounds.yMax - bounds.yMin)) * SVG_H,
    [bounds.yMin, bounds.yMax]
  );

  const xStep = useMemo(
    () => niceTickStep(bounds.xMax - bounds.xMin, 10),
    [bounds.xMax, bounds.xMin]
  );
  const yStep = useMemo(
    () => niceTickStep(bounds.yMax - bounds.yMin, 7),
    [bounds.yMax, bounds.yMin]
  );
  const xTicks = useMemo(
    () => generateTicks(bounds.xMin, bounds.xMax, xStep),
    [bounds.xMin, bounds.xMax, xStep]
  );
  const yTicks = useMemo(
    () => generateTicks(bounds.yMin, bounds.yMax, yStep),
    [bounds.yMin, bounds.yMax, yStep]
  );

  // Sample SVG paths + detect roots on primary visible curve
  const plottedCurves = useMemo(() => {
    const samples = 520;
    const dx = (bounds.xMax - bounds.xMin) / samples;
    const ySpan = bounds.yMax - bounds.yMin;

    return compiledFunctions.map((fn, fnIndex) => {
      if (!fn.visible || fn.compiled.error) {
        return {
          ...fn,
          paths: [] as string[],
          roots: [] as Array<{ x: number; y: number }>,
          yIntercept: null as number | null,
        };
      }

      const paths: string[] = [];
      let currentSeg: string[] = [];
      let prevX: number | null = null;
      let prevY: number | null = null;
      const roots: Array<{ x: number; y: number }> = [];

      for (let i = 0; i <= samples; i++) {
        const x = bounds.xMin + i * dx;
        const y = fn.compiled.evaluateAt(x);

        if (y === null || !Number.isFinite(y)) {
          if (currentSeg.length > 1) paths.push(currentSeg.join(' '));
          currentSeg = [];
          prevX = null;
          prevY = null;
          continue;
        }

        // Detect sign change root on primary visible curve (or first curve)
        if (
          fnIndex === 0 &&
          prevX !== null &&
          prevY !== null &&
          Math.abs(y - prevY) < ySpan * 1.2
        ) {
          if (prevY === 0) {
            roots.push({ x: cleanFloat(prevX), y: 0 });
          } else if ((prevY < 0 && y > 0) || (prevY > 0 && y < 0)) {
            // Bisection refinement (12 steps)
            let lo = prevX;
            let hi = x;
            let fLo = prevY;
            for (let b = 0; b < 12; b++) {
              const mid = 0.5 * (lo + hi);
              const fMid = fn.compiled.evaluateAt(mid);
              if (fMid === null) break;
              if ((fLo < 0 && fMid <= 0) || (fLo > 0 && fMid >= 0)) {
                lo = mid;
                fLo = fMid;
              } else {
                hi = mid;
              }
            }
            const rootX = cleanFloat(0.5 * (lo + hi));
            const checkY = fn.compiled.evaluateAt(rootX);
            if (checkY !== null && Math.abs(checkY) < ySpan * 0.05) {
              roots.push({ x: rootX, y: 0 });
            }
          }
        }

        // Break path on huge vertical asymptote jumps
        if (prevY !== null && Math.abs(y - prevY) > ySpan * 1.5) {
          if (currentSeg.length > 1) paths.push(currentSeg.join(' '));
          currentSeg = [];
        }

        const clampedY = Math.max(
          bounds.yMin - ySpan * 0.5,
          Math.min(bounds.yMax + ySpan * 0.5, y)
        );
        const sx = toSvgX(x);
        const sy = toSvgY(clampedY);
        currentSeg.push(`${currentSeg.length === 0 ? 'M' : 'L'}${sx.toFixed(2)},${sy.toFixed(2)}`);

        prevX = x;
        prevY = y;
      }

      if (currentSeg.length > 1) paths.push(currentSeg.join(' '));

      const y0 =
        bounds.xMin <= 0 && bounds.xMax >= 0
          ? fn.compiled.evaluateAt(0)
          : null;

      return {
        ...fn,
        paths,
        roots: roots.slice(0, 12),
        yIntercept: y0 !== null && Number.isFinite(y0) ? cleanFloat(y0) : null,
      };
    });
  }, [compiledFunctions, bounds, toSvgX, toSvgY]);

  const hoverValues = useMemo(() => {
    if (!hoverScreen) return [];
    return compiledFunctions
      .filter((f) => f.visible && !f.compiled.error)
      .map((f) => ({
        id: f.id,
        expression: f.expression,
        color: f.color,
        y: f.compiled.evaluateAt(hoverScreen.mathX),
      }));
  }, [hoverScreen, compiledFunctions]);

  const probeNumericX = useMemo(() => {
    const n = Number(probeXInput.trim());
    return Number.isFinite(n) ? n : null;
  }, [probeXInput]);

  const probeEvaluations = useMemo(() => {
    if (probeNumericX === null) return [];
    return compiledFunctions
      .filter((f) => f.visible && !f.compiled.error)
      .map((f) => ({
        id: f.id,
        expression: f.expression,
        color: f.color,
        y: f.compiled.evaluateAt(probeNumericX),
      }));
  }, [probeNumericX, compiledFunctions]);

  const zoomAt = (factor: number, centerX?: number, centerY?: number) => {
    recordCalculatorOperation();
    setBounds((prev) => {
      const cx = centerX ?? (prev.xMin + prev.xMax) / 2;
      const cy = centerY ?? (prev.yMin + prev.yMax) / 2;
      const nextXMin = cx + (prev.xMin - cx) * factor;
      const nextXMax = cx + (prev.xMax - cx) * factor;
      const nextYMin = cy + (prev.yMin - cy) * factor;
      const nextYMax = cy + (prev.yMax - cy) * factor;
      if (nextXMax - nextXMin < 1e-4 || nextXMax - nextXMin > 1e6) return prev;
      return {
        xMin: cleanFloat(nextXMin),
        xMax: cleanFloat(nextXMax),
        yMin: cleanFloat(nextYMin),
        yMax: cleanFloat(nextYMax),
      };
    });
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    activePointersRef.current.set(e.pointerId, {
      clientX: e.clientX,
      clientY: e.clientY,
    });

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY);
      const svg = svgRef.current;
      if (svg && dist > 4) {
        const rect = svg.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return;
        const midClientX = (pts[0].clientX + pts[1].clientX) / 2;
        const midClientY = (pts[0].clientY + pts[1].clientY) / 2;
        const relX = (midClientX - rect.left) / rect.width;
        const relY = (midClientY - rect.top) / rect.height;
        dragRef.current = null;
        pinchRef.current = {
          startDist: dist,
          startBounds: bounds,
          centerX: bounds.xMin + relX * (bounds.xMax - bounds.xMin),
          centerY: bounds.yMax - relY * (bounds.yMax - bounds.yMin),
        };
      }
      return;
    }

    if (activePointersRef.current.size === 1) {
      pinchRef.current = null;
      dragRef.current = {
        startClientX: e.clientX,
        startClientY: e.clientY,
        startBounds: bounds,
      };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, {
        clientX: e.clientX,
        clientY: e.clientY,
      });
    }

    if (pinchRef.current && activePointersRef.current.size >= 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].clientX - pts[0].clientX, pts[1].clientY - pts[0].clientY);
      if (dist > 4) {
        const sb = pinchRef.current.startBounds;
        const factor = pinchRef.current.startDist / dist;
        const nextXMin = pinchRef.current.centerX + (sb.xMin - pinchRef.current.centerX) * factor;
        const nextXMax = pinchRef.current.centerX + (sb.xMax - pinchRef.current.centerX) * factor;
        const nextYMin = pinchRef.current.centerY + (sb.yMin - pinchRef.current.centerY) * factor;
        const nextYMax = pinchRef.current.centerY + (sb.yMax - pinchRef.current.centerY) * factor;
        if (nextXMax - nextXMin >= 1e-4 && nextXMax - nextXMin <= 1e6) {
          recordCalculatorOperation();
          setBounds({
            xMin: cleanFloat(nextXMin),
            xMax: cleanFloat(nextXMax),
            yMin: cleanFloat(nextYMin),
            yMax: cleanFloat(nextYMax),
          });
        }
      }
      return;
    }

    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;

    if (dragRef.current) {
      const dxPixels = e.clientX - dragRef.current.startClientX;
      const dyPixels = e.clientY - dragRef.current.startClientY;
      if (Math.abs(dxPixels) > 2 || Math.abs(dyPixels) > 2) {
        recordCalculatorOperation();
      }
      const sb = dragRef.current.startBounds;
      const dxMath = (dxPixels / rect.width) * (sb.xMax - sb.xMin);
      const dyMath = (dyPixels / rect.height) * (sb.yMax - sb.yMin);
      setBounds({
        xMin: cleanFloat(sb.xMin - dxMath),
        xMax: cleanFloat(sb.xMax - dxMath),
        yMin: cleanFloat(sb.yMin + dyMath),
        yMax: cleanFloat(sb.yMax + dyMath),
      });
    }

    const mathX = bounds.xMin + relX * (bounds.xMax - bounds.xMin);
    const mathY = bounds.yMax - relY * (bounds.yMax - bounds.yMin);
    setHoverScreen({
      svgX: relX * SVG_W,
      svgY: relY * SVG_H,
      mathX,
      mathY,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (pinchRef.current && activePointersRef.current.size < 2) {
      pinchRef.current = null;
      if (activePointersRef.current.size === 1) {
        const remaining = Array.from(activePointersRef.current.values())[0];
        dragRef.current = {
          startClientX: remaining.clientX,
          startClientY: remaining.clientY,
          startBounds: bounds,
        };
      }
    } else if (activePointersRef.current.size === 0) {
      dragRef.current = null;
    }
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
  };

  const handleWheel = (e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const relX = (e.clientX - rect.left) / rect.width;
    const relY = (e.clientY - rect.top) / rect.height;
    const cx = bounds.xMin + relX * (bounds.xMax - bounds.xMin);
    const cy = bounds.yMax - relY * (bounds.yMax - bounds.yMin);
    const factor = e.deltaY > 0 ? 1.15 : 0.87;
    zoomAt(factor, cx, cy);
  };

  const handleAddFunction = () => {
    if (functions.length >= 4) return;
    const nextColor =
      PLOT_COLORS[functions.length % PLOT_COLORS.length];
    const id = `f${Date.now()}`;
    onChangeFunctions([
      ...functions,
      { id, expression: '', color: nextColor, visible: true },
    ]);
    setActiveInputId(id);
  };

  const handleInsertSyntax = (snippet: string) => {
    const targetId =
      functions.find((f) => f.id === activeInputId)?.id ?? functions[0]?.id;
    if (!targetId) return;
    onChangeFunctions(
      functions.map((f) =>
        f.id === targetId ? { ...f, expression: f.expression + snippet } : f
      )
    );
  };

  const handleApplyPreset = (exprs: string[]) => {
    const next: PlotFunctionItem[] = exprs.map((expr, idx) => ({
      id: `f-${idx + 1}`,
      expression: expr,
      color: PLOT_COLORS[idx % PLOT_COLORS.length],
      visible: true,
    }));
    onChangeFunctions(next);
    setActiveInputId(next[0].id);
    setBounds(DEFAULT_BOUNDS);
  };

  const handleLogPrimaryProbe = () => {
    if (!onLogPointEvaluation || probeNumericX === null) return;
    const first = probeEvaluations[0];
    if (!first || first.y === null) return;
    const exprLabel = first.expression.replace(/\bx\b/gi, `(${probeNumericX})`);
    onLogPointEvaluation({
      expression: `f(${probeNumericX}) for ${first.expression}`,
      value: first.y,
      formatted: formatNumber(first.y, 'DEC'),
    });
    void exprLabel;
    setLoggedProbe(true);
    setTimeout(() => setLoggedProbe(false), 1500);
  };

  const primaryCurve = plottedCurves[0];
  const axisX = toSvgX(0);
  const axisY = toSvgY(0);

  return (
    <section
      aria-label="Function Grapher"
      className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
    >
      {/* Top Toolbar: Angle Mode, Presets, View Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 max-w-full">
          <div
            role="group"
            aria-label="Grapher angle mode"
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800"
          >
            {(['DEG', 'RAD', 'GRAD'] as AngleMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeAngleMode(mode)}
                className={`px-2.5 py-1 min-h-[44px] sm:min-h-0 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  angleMode === mode
                    ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          <div className="flex sm:flex-wrap items-center gap-1.5 sm:gap-1 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => handleApplyPreset(p.exprs)}
                className="px-2.5 sm:px-2 py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => zoomAt(0.75)}
            title="Zoom in"
            aria-label="Zoom in"
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => zoomAt(1.33)}
            title="Zoom out"
            aria-label="Zoom out"
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setBounds(DEFAULT_BOUNDS)}
            title="Reset viewport (-10 to 10)"
            className="inline-flex items-center gap-1 px-3 sm:px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Function Expressions List + Quick Syntax Strip */}
      <div className="space-y-2">
        <div className="space-y-1.5">
          {compiledFunctions.map((fn, idx) => (
            <div key={fn.id} className="space-y-1">
              <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 focus-within:border-amber-500">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: fn.color }}
                  aria-hidden="true"
                />
                <span className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400 shrink-0">
                  f{idx + 1}(x) =
                </span>
                <input
                  type="text"
                  value={fn.expression}
                  onFocus={() => setActiveInputId(fn.id)}
                  onChange={(e) =>
                    onChangeFunctions(
                      functions.map((item) =>
                        item.id === fn.id
                          ? { ...item, expression: e.target.value }
                          : item
                      )
                    )
                  }
                  placeholder="e.g. x^2 - 2x - 3 or sin(x)"
                  aria-label={`Function f${idx + 1}(x)`}
                  spellCheck={false}
                  autoComplete="off"
                  className="flex-1 min-w-0 min-h-[40px] sm:min-h-0 bg-transparent font-mono text-base sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
                />

                {fn.compiled.error && fn.expression.trim() && (
                  <span className="hidden sm:inline text-[11px] font-mono text-rose-600 dark:text-rose-400 truncate max-w-[160px] shrink-0">
                    {fn.compiled.error}
                  </span>
                )}

                <button
                  type="button"
                  onClick={() =>
                    onChangeFunctions(
                      functions.map((item) =>
                        item.id === fn.id
                          ? { ...item, visible: !item.visible }
                          : item
                      )
                    )
                  }
                  title={fn.visible ? 'Hide curve' : 'Show curve'}
                  aria-label={fn.visible ? 'Hide curve' : 'Show curve'}
                  className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1 rounded text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0"
                >
                  {fn.visible ? (
                    <Eye className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  ) : (
                    <EyeOff className="w-4 h-4 sm:w-3.5 sm:h-3.5 opacity-50" />
                  )}
                </button>

                {functions.length > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      onChangeFunctions(
                        functions.filter((item) => item.id !== fn.id)
                      )
                    }
                    title="Remove function"
                    aria-label="Remove function"
                    className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 shrink-0"
                  >
                    <Trash2 className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
                  </button>
                )}
              </div>
              {fn.compiled.error && fn.expression.trim() && (
                <p className="sm:hidden px-2 text-xs font-mono text-rose-600 dark:text-rose-400">
                  {fn.compiled.error}
                </p>
              )}
            </div>
          ))}
        </div>

        {/* Quick Math Symbols & Add Function */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex sm:flex-wrap items-center gap-1 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
            {[
              { label: 'x', insert: 'x' },
              { label: 'x²', insert: '^2' },
              { label: 'x³', insert: '^3' },
              { label: '√', insert: 'sqrt(' },
              { label: 'sin', insert: 'sin(' },
              { label: 'cos', insert: 'cos(' },
              { label: 'tan', insert: 'tan(' },
              { label: 'ln', insert: 'ln(' },
              { label: 'exp', insert: 'exp(' },
              { label: '|x|', insert: 'abs(' },
              { label: 'π', insert: 'π' },
            ].map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleInsertSyntax(chip.insert)}
                className="px-2.5 sm:px-2 py-1 min-h-[40px] sm:min-h-0 text-xs font-mono rounded border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-400 transition-colors shrink-0"
              >
                {chip.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleAddFunction}
            disabled={functions.length >= 4}
            className="inline-flex items-center gap-1 px-3 sm:px-2.5 py-1.5 sm:py-1 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add f(x)</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG Coordinate Canvas */}
      <div className="relative rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFBFD] dark:bg-[#090C12] overflow-hidden select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onPointerLeave={() => {
            activePointersRef.current.clear();
            pinchRef.current = null;
            dragRef.current = null;
            setHoverScreen(null);
          }}
          onWheel={handleWheel}
          className="w-full aspect-[800/460] max-h-[460px] block cursor-crosshair touch-none"
          role="img"
          aria-label="Cartesian coordinate plane plotting functions"
        >
          {/* Vertical Gridlines & X Tick Labels */}
          {xTicks.map((t) => {
            const sx = toSvgX(t);
            const isOrigin = t === 0;
            return (
              <g key={`x-${t}`}>
                <line
                  x1={sx}
                  y1={0}
                  x2={sx}
                  y2={SVG_H}
                  className={
                    isOrigin
                      ? 'stroke-slate-400 dark:stroke-slate-600'
                      : 'stroke-slate-200/85 dark:stroke-slate-800/80'
                  }
                  strokeWidth={isOrigin ? 1.25 : 0.8}
                />
                {!isOrigin && (
                  <text
                    x={sx}
                    y={
                      axisY >= 16 && axisY <= SVG_H - 18
                        ? axisY + 14
                        : SVG_H - 6
                    }
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
                  >
                    {formatTickLabel(t)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Horizontal Gridlines & Y Tick Labels */}
          {yTicks.map((t) => {
            const sy = toSvgY(t);
            const isOrigin = t === 0;
            return (
              <g key={`y-${t}`}>
                <line
                  x1={0}
                  y1={sy}
                  x2={SVG_W}
                  y2={sy}
                  className={
                    isOrigin
                      ? 'stroke-slate-400 dark:stroke-slate-600'
                      : 'stroke-slate-200/85 dark:stroke-slate-800/80'
                  }
                  strokeWidth={isOrigin ? 1.25 : 0.8}
                />
                {!isOrigin && (
                  <text
                    x={
                      axisX >= 28 && axisX <= SVG_W - 14
                        ? axisX - 6
                        : 6
                    }
                    y={sy + 3}
                    textAnchor={
                      axisX >= 28 && axisX <= SVG_W - 14 ? 'end' : 'start'
                    }
                    className="fill-slate-500 dark:fill-slate-400 font-mono text-[10px]"
                  >
                    {formatTickLabel(t)}
                  </text>
                )}
              </g>
            );
          })}

          {/* Plotted Function Curves */}
          {plottedCurves.map((curve) =>
            curve.paths.map((d, segIdx) => (
              <path
                key={`${curve.id}-${segIdx}`}
                d={d}
                fill="none"
                stroke={curve.color}
                strokeWidth={2.2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))
          )}

          {/* Root Markers on Primary Curve */}
          {primaryCurve?.visible &&
            primaryCurve.roots.map((r, idx) => {
              const rx = toSvgX(r.x);
              const ry = toSvgY(0);
              if (rx < 0 || rx > SVG_W || ry < 0 || ry > SVG_H) return null;
              return (
                <g key={`root-${idx}`}>
                  <circle
                    cx={rx}
                    cy={ry}
                    r={4}
                    fill="#FFFFFF"
                    stroke={primaryCurve.color}
                    strokeWidth={2}
                  />
                </g>
              );
            })}

          {/* Crosshair Probe */}
          {hoverScreen && (
            <g>
              <line
                x1={hoverScreen.svgX}
                y1={0}
                x2={hoverScreen.svgX}
                y2={SVG_H}
                className="stroke-slate-400/70 dark:stroke-slate-500/70"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              <line
                x1={0}
                y1={hoverScreen.svgY}
                x2={SVG_W}
                y2={hoverScreen.svgY}
                className="stroke-slate-400/70 dark:stroke-slate-500/70"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {hoverValues.map((hv) => {
                if (hv.y === null) return null;
                const sy = toSvgY(hv.y);
                if (sy < -10 || sy > SVG_H + 10) return null;
                return (
                  <circle
                    key={`probe-${hv.id}`}
                    cx={hoverScreen.svgX}
                    cy={sy}
                    r={4.5}
                    fill={hv.color}
                    stroke="#FFFFFF"
                    strokeWidth={1.5}
                  />
                );
              })}
            </g>
          )}
        </svg>

        {/* Live Coordinate HUD */}
        <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#121721]/95 flex flex-wrap items-center justify-between gap-2 text-xs font-mono tabular-nums">
          <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-300">
            {hoverScreen ? (
              <>
                <span>
                  x ={' '}
                  <strong className="text-slate-900 dark:text-slate-100">
                    {cleanFloat(hoverScreen.mathX).toFixed(3)}
                  </strong>
                </span>
                {hoverValues.map((hv, idx) => (
                  <span key={hv.id} className="inline-flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-xs"
                      style={{ backgroundColor: hv.color }}
                    />
                    <span>
                      f{idx + 1}(x) ={' '}
                      <strong className="text-slate-900 dark:text-slate-100">
                        {hv.y !== null ? cleanFloat(hv.y).toPrecision(6) : 'undef'}
                      </strong>
                    </span>
                  </span>
                ))}
              </>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">
                <span className="sm:hidden">Drag to pan · Pinch or +/- to zoom</span>
                <span className="hidden sm:inline">
                  Drag to pan · Scroll to zoom · Hover to inspect coordinates
                </span>
              </span>
            )}
          </div>

          <span className="text-[11px] text-slate-500 dark:text-slate-400 shrink-0">
            [{bounds.xMin.toFixed(1)}, {bounds.xMax.toFixed(1)}] × [
            {bounds.yMin.toFixed(1)}, {bounds.yMax.toFixed(1)}]
          </span>
        </div>
      </div>

      {/* Bottom Row: Point Evaluator & Detected Features */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Point Evaluator f(x) */}
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="graph-probe-x"
              className="text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Evaluate at x
            </label>
            {onLogPointEvaluation && (
              <button
                type="button"
                onClick={handleLogPrimaryProbe}
                disabled={
                  probeNumericX === null ||
                  !probeEvaluations[0] ||
                  probeEvaluations[0].y === null
                }
                className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-2 sm:px-0 text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline disabled:opacity-40"
              >
                {loggedProbe ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Logged</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-3.5 h-3.5" />
                    <span>Log f₁(x)</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
              x =
            </span>
            <input
              id="graph-probe-x"
              type="text"
              inputMode="decimal"
              value={probeXInput}
              onChange={(e) => setProbeXInput(e.target.value)}
              className="w-28 min-h-[44px] sm:min-h-0 px-2.5 py-1 text-base sm:text-xs font-mono tabular-nums bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 focus:outline-none focus:border-amber-500"
            />
            <div className="flex-1 flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums min-w-0">
              {probeEvaluations.map((ev, idx) => (
                <span key={ev.id} className="text-slate-700 dark:text-slate-200">
                  f{idx + 1} ={' '}
                  <strong>
                    {ev.y !== null ? formatNumber(ev.y, 'DEC') : 'undef'}
                  </strong>
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Detected Primary Intercepts */}
        <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 space-y-1.5">
          <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            Primary Curve Intercepts (in view)
          </p>
          <div className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-400 space-y-1">
            <p>
              Y-intercept:{' '}
              <span className="text-slate-900 dark:text-slate-100">
                {primaryCurve?.yIntercept !== null &&
                primaryCurve?.yIntercept !== undefined
                  ? `(0, ${formatNumber(primaryCurve.yIntercept, 'DEC')})`
                  : '—'}
              </span>
            </p>
            <p className="truncate">
              X-intercepts:{' '}
              <span className="text-slate-900 dark:text-slate-100">
                {primaryCurve && primaryCurve.roots.length > 0
                  ? primaryCurve.roots
                      .map((r) => `(${Number(r.x.toPrecision(4))}, 0)`)
                      .join(', ')
                  : 'None detected in current window'}
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
