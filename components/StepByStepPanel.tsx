'use client';

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ListOrdered, RotateCcw } from 'lucide-react';

export interface SolutionStepItem {
  title: string;
  detail: string;
  expressionState?: string;
}

interface StepByStepPanelProps {
  title?: string;
  steps: SolutionStepItem[];
  defaultMode?: 'all' | 'walkthrough';
}

export default function StepByStepPanel({
  title = 'Step-by-Step Solution',
  steps,
  defaultMode = 'all',
}: StepByStepPanelProps) {
  const [viewMode, setViewMode] = useState<'all' | 'walkthrough'>(defaultMode);
  const [revealedCount, setRevealedCount] = useState<number>(1);

  if (steps.length === 0) return null;

  const clampedRevealed = Math.min(Math.max(1, revealedCount), steps.length);
  const visibleSteps =
    viewMode === 'all' ? steps : steps.slice(0, clampedRevealed);

  return (
    <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-3">
      {/* Header & View Mode Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ListOrdered
            className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
            {title}
          </h3>
          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
            ({viewMode === 'all' ? `${steps.length} steps` : `${clampedRevealed}/${steps.length}`})
          </span>
        </div>

        {steps.length > 1 && (
          <div className="flex items-center gap-1.5">
            <div
              role="group"
              aria-label="Step display mode"
              className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-md"
            >
              <button
                type="button"
                data-ui-only="true"
                onClick={() => setViewMode('all')}
                className={`min-h-[38px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 text-xs sm:text-[11px] font-medium rounded transition-colors ${
                  viewMode === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                All Steps
              </button>
              <button
                type="button"
                data-ui-only="true"
                onClick={() => {
                  setViewMode('walkthrough');
                  setRevealedCount(1);
                }}
                className={`min-h-[38px] sm:min-h-0 px-2.5 sm:px-2 py-1 sm:py-0.5 text-xs sm:text-[11px] font-medium rounded transition-colors ${
                  viewMode === 'walkthrough'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Walkthrough
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Step List */}
      <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
        {visibleSteps.map((step, idx) => (
          <div
            key={`${idx}-${step.title}`}
            className="py-2.5 first:pt-0 last:pb-0 flex items-start gap-3"
          >
            <span className="mt-0.5 w-5 h-5 rounded bg-slate-200/80 dark:bg-slate-800 text-[11px] font-mono font-semibold text-slate-700 dark:text-slate-300 flex items-center justify-center shrink-0">
              {idx + 1}
            </span>
            <div className="flex-1 min-w-0 flex flex-wrap items-baseline justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  {step.title}
                </p>
                <p className="mt-0.5 font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 break-words">
                  {step.detail}
                </p>
              </div>
              {step.expressionState && (
                <span className="font-mono tabular-nums text-xs font-semibold text-amber-700 dark:text-amber-400 break-all">
                  {step.expressionState}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Interactive Walkthrough Controls */}
      {viewMode === 'walkthrough' && steps.length > 1 && (
        <div className="pt-2 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-ui-only="true"
              onClick={() => setRevealedCount((c) => Math.max(1, c - 1))}
              disabled={clampedRevealed <= 1}
              className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Prev</span>
            </button>
            <button
              type="button"
              data-ui-only="true"
              onClick={() =>
                setRevealedCount((c) => Math.min(steps.length, c + 1))
              }
              disabled={clampedRevealed >= steps.length}
              className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-3 sm:px-2.5 py-1.5 sm:py-1 text-xs font-medium rounded-md bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <span>Next Step</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              data-ui-only="true"
              onClick={() => setRevealedCount(1)}
              disabled={clampedRevealed <= 1}
              className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 disabled:opacity-40"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              data-ui-only="true"
              onClick={() => setRevealedCount(steps.length)}
              disabled={clampedRevealed >= steps.length}
              className="min-h-[44px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-xs font-medium text-amber-700 dark:text-amber-400 hover:underline disabled:opacity-40"
            >
              Reveal All
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
