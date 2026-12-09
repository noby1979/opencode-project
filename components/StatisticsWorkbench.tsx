'use client';

import React, { useMemo, useState } from 'react';
import { BarChart3, Check, Copy, LineChart, Sigma } from 'lucide-react';
import { analyzeStatistics } from '@/lib/advanced-math';
import { formatForInput } from '@/lib/math-engine';
import {
  frequencyTable,
  histogram,
  parseNumberList,
  percentile,
  zScore,
  type HistogramBin,
} from '@/lib/statistics';
import StepByStepPanel, { type SolutionStepItem } from './StepByStepPanel';

const SAMPLE_X = '12, 15, 14, 10, 18, 17, 13, 16, 11, 14';
const SAMPLE_Y = '2.1, 3.9, 6.2, 8.1, 9.8, 12.2, 13.9, 16.3';

const X_PRESETS: Array<{ label: string; x: string; y?: string }> = [
  { label: 'Sample data', x: SAMPLE_X },
  { label: 'Exam scores', x: '72, 88, 91, 65, 79, 84, 90, 77, 69, 95, 81, 73' },
  { label: 'With ties', x: '4, 4, 4, 2, 7, 2, 9, 4, 7, 2' },
  { label: 'Two vars', x: '1, 2, 3, 4, 5, 6, 7, 8', y: SAMPLE_Y },
];

function fmt(v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return formatForInput(v);
}

export default function StatisticsWorkbench() {
  const [xInput, setXInput] = useState(SAMPLE_X);
  const [yInput, setYInput] = useState('');
  const [binCount, setBinCount] = useState('');
  const [pct, setPct] = useState('50');
  const [zValue, setZValue] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1400);
    } catch {
      // ignore
    }
  };

  const result = useMemo(() => analyzeStatistics({ xInput, yInput }), [xInput, yInput]);

  const xs = useMemo(() => {
    try {
      return parseNumberList(xInput);
    } catch {
      return [];
    }
  }, [xInput]);

  const histBins = useMemo(() => {
    if (xs.length === 0) return [];
    const bins = binCount.trim() === '' ? undefined : Number(binCount);
    const k = bins !== undefined && Number.isFinite(bins) && bins > 0 ? bins : undefined;
    return histogram(xs, k);
  }, [xs, binCount]);

  const freqRows = useMemo(() => frequencyTable(xs), [xs]);

  const pctValue = useMemo(() => {
    const p = Number(pct);
    if (xs.length === 0 || !Number.isFinite(p)) return null;
    return percentile(xs, p);
  }, [xs, pct]);

  const z = useMemo(() => {
    const v = Number(zValue);
    if (zValue.trim() === '' || !Number.isFinite(v)) return null;
    return zScore(v, result.mean, result.popStdDev);
  }, [zValue, result.mean, result.popStdDev]);

  const steps: SolutionStepItem[] = result.steps.map((s) => ({
    title: s.title,
    detail: s.detail,
    expressionState: s.expressionState,
  }));

  const maxBinCount = histBins.reduce((m, b) => Math.max(m, b.count), 0);

  return (
    <div className="space-y-4">
      {/* Header + inputs */}
      <div className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-amber-600 dark:text-amber-400" />
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Statistics</h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Dataset X <span className="text-slate-400">(comma / space separated)</span>
            </label>
            <textarea
              value={xInput}
              onChange={(e) => setXInput(e.target.value)}
              rows={3}
              spellCheck={false}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-y"
              placeholder="e.g. 12, 15, 14, 10, 18"
            />
          </div>
          <div>
            <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
              Paired Y <span className="text-slate-400">(optional, for regression; same length as X)</span>
            </label>
            <textarea
              value={yInput}
              onChange={(e) => setYInput(e.target.value)}
              rows={3}
              spellCheck={false}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500 resize-y"
              placeholder="e.g. 2.1, 3.9, 6.2, 8.1"
            />
          </div>
        </div>

        <div className="flex sm:flex-wrap gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
          {X_PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => {
                setXInput(p.x);
                setYInput(p.y ?? '');
              }}
              className="px-2.5 sm:px-2 py-1 min-h-[40px] sm:min-h-0 text-xs sm:text-[11px] font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {result.error ? (
        <p className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/50 bg-rose-50 dark:bg-rose-950/30 text-sm text-rose-600 dark:text-rose-400">
          {result.error}
        </p>
      ) : (
        <>
          {/* Central tendency */}
          <section className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Central Tendency
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Stat label="Count (n)" value={fmt(result.count)} k="n" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Sum (Σx)" value={fmt(result.sum)} k="sum" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Mean (x̄)" value={fmt(result.mean)} k="mean" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Median" value={fmt(result.median)} k="median" copied={copiedKey} onCopy={copyValue} />
              <Stat
                label="Mode(s)"
                value={result.modes.length === 0 ? 'none' : result.modes.map(fmt).join(', ')}
                k="mode"
                copied={copiedKey}
                onCopy={copyValue}
              />
              <Stat label="Min" value={fmt(result.min)} k="min" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Max" value={fmt(result.max)} k="max" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Range" value={fmt(result.range)} k="range" copied={copiedKey} onCopy={copyValue} />
            </div>
          </section>

          {/* Dispersion */}
          <section className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Dispersion &amp; Spread
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <Stat label="Sample variance (s²)" value={fmt(result.sampleVariance)} k="svar" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Pop. variance (σ²)" value={fmt(result.popVariance)} k="pvar" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Sample SD (s)" value={fmt(result.sampleStdDev)} k="ssd" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Pop. SD (σ)" value={fmt(result.popStdDev)} k="psd" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Q1" value={fmt(result.q1)} k="q1" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Q3" value={fmt(result.q3)} k="q3" copied={copiedKey} onCopy={copyValue} />
              <Stat label="IQR" value={fmt(result.iqr)} k="iqr" copied={copiedKey} onCopy={copyValue} />
              <Stat label="SEM" value={fmt(result.sem)} k="sem" copied={copiedKey} onCopy={copyValue} />
              <Stat label="Skewness" value={result.skewness === null ? '—' : fmt(result.skewness)} k="skew" copied={copiedKey} onCopy={copyValue} />
            </div>

            {/* Percentile lookup */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-end gap-2.5 sm:gap-3 pt-1">
              <div className="w-full sm:w-32">
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  Percentile p
                </label>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={pct}
                  onChange={(e) => setPct(e.target.value)}
                  className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
              <div className="self-end px-3 py-2 min-h-[44px] sm:min-h-0 flex items-center rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-sm font-mono truncate">
                <span>
                  P{pct || '?'} = <span className="font-semibold">{pctValue === null ? '—' : fmt(pctValue)}</span>
                </span>
              </div>

              <div className="w-full sm:w-32">
                <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                  z-score of value
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={zValue}
                  onChange={(e) => setZValue(e.target.value)}
                  className="w-full px-3 py-2 min-h-[44px] sm:min-h-0 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-sm font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="value"
                />
              </div>
              <div className="self-end px-3 py-2 min-h-[44px] sm:min-h-0 flex items-center rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-sm font-mono truncate">
                <span>
                  z = <span className="font-semibold">{z === null ? '—' : fmt(z)}</span>
                </span>
              </div>
            </div>
          </section>

          {/* Regression */}
          {result.regression && (
            <section className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <LineChart className="w-3.5 h-3.5" />
                Linear Regression (OLS)
              </h3>
              <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 break-all">
                y = {result.regression.equationExpr}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Stat label="Slope" value={fmt(result.regression.slope)} k="slope" copied={copiedKey} onCopy={copyValue} />
                <Stat label="Intercept" value={fmt(result.regression.intercept)} k="intercept" copied={copiedKey} onCopy={copyValue} />
                <Stat label="Pearson r" value={fmt(result.regression.r)} k="r" copied={copiedKey} onCopy={copyValue} />
                <Stat label="R²" value={fmt(result.regression.rSquared)} k="r2" copied={copiedKey} onCopy={copyValue} />
                <Stat label="RMSE" value={fmt(result.regression.rmse)} k="rmse" copied={copiedKey} onCopy={copyValue} />
              </div>
            </section>
          )}

          {/* Histogram */}
          <section className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Histogram
              </h3>
              <div className="flex items-center gap-2">
                <label className="text-[11px] text-slate-500 dark:text-slate-400">Bins</label>
                <input
                  type="number"
                  min={1}
                  value={binCount}
                  onChange={(e) => setBinCount(e.target.value)}
                  placeholder="auto"
                  className="w-20 min-h-[44px] sm:min-h-0 px-2 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-base sm:text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>
            <Histogram bins={histBins} maxCount={maxBinCount} />
          </section>

          {/* Frequency table */}
          {freqRows.length > 0 && (
            <section className="p-4 sm:p-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#121721] space-y-3">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Sigma className="w-3.5 h-3.5" />
                Frequency Table
              </h3>
              <div className="max-h-56 overflow-auto rounded-lg border border-slate-200 dark:border-slate-800">
                <table className="w-full min-w-[300px] text-xs font-mono tabular-nums">
                  <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 sticky top-0">
                    <tr>
                      <th className="px-2 py-1.5 text-left whitespace-nowrap">Value</th>
                      <th className="px-2 py-1.5 text-right whitespace-nowrap">Count</th>
                      <th className="px-2 py-1.5 text-right whitespace-nowrap">Rel. freq</th>
                      <th className="px-2 py-1.5 text-right whitespace-nowrap">Cum. freq</th>
                    </tr>
                  </thead>
                  <tbody>
                    {freqRows.map((r, i) => (
                      <tr key={i} className="border-t border-slate-100 dark:border-slate-800">
                        <td className="px-2 py-1 text-slate-700 dark:text-slate-200">{fmt(r.value)}</td>
                        <td className="px-2 py-1 text-right text-slate-700 dark:text-slate-200">{r.count}</td>
                        <td className="px-2 py-1 text-right text-slate-500 dark:text-slate-400">{fmt(r.relFreq)}</td>
                        <td className="px-2 py-1 text-right text-slate-500 dark:text-slate-400">{r.cumFreq}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Steps */}
          <StepByStepPanel title="Statistical Walkthrough" steps={steps} />
        </>
      )}
    </div>
  );
}

function Histogram({ bins, maxCount }: { bins: HistogramBin[]; maxCount: number }) {
  if (bins.length === 0) return <p className="text-xs text-slate-400">No data.</p>;
  return (
    <div className="space-y-1.5">
      {bins.map((b, i) => (
        <div key={i} className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
          <span className="w-24 sm:w-32 shrink-0 text-slate-500 dark:text-slate-400 truncate">
            [{fmt(b.lo)}, {fmt(b.hi)}
            {i === bins.length - 1 ? ']' : ')'}
          </span>
          <div className="flex-1 h-4 rounded bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-amber-500 dark:bg-amber-500"
              style={{ width: `${maxCount > 0 ? (b.count / maxCount) * 100 : 0}%` }}
            />
          </div>
          <span className="w-8 shrink-0 text-right text-slate-600 dark:text-slate-300">{b.count}</span>
        </div>
      ))}
    </div>
  );
}

function Stat({
  label,
  value,
  k,
  copied,
  onCopy,
}: {
  label: string;
  value: string;
  k: string;
  copied: string | null;
  onCopy: (key: string, val: string) => void;
}) {
  return (
    <div className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50">
      <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">{label}</p>
      <div className="flex items-center justify-between gap-1">
        <p className="font-mono text-sm font-semibold text-slate-900 dark:text-slate-100 break-all">{value}</p>
        <button
          type="button"
          data-ui-only="true"
          onClick={() => onCopy(k, value)}
          className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 flex items-center justify-center shrink-0 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded"
          aria-label={`Copy ${label}`}
        >
          {copied === k ? <Check className="w-3.5 h-3.5 sm:w-3 sm:h-3" /> : <Copy className="w-3.5 h-3.5 sm:w-3 sm:h-3" />}
        </button>
      </div>
    </div>
  );
}
