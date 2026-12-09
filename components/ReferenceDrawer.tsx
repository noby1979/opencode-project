'use client';

import React, { useState } from 'react';
import { X, Plus } from 'lucide-react';
import { ADVANCED_FUNCTION_CATALOG, PHYSICAL_CONSTANTS } from '@/lib/math-engine';
import type { PhysicalConstant } from '@/lib/types';

interface ReferenceDrawerProps {
  open: boolean;
  onClose: () => void;
  onInsertConstant: (token: string) => void;
}

const SHORTCUTS: Array<{ keys: string; action: string }> = [
  { keys: '0–9, .', action: 'Enter digits and decimal point' },
  { keys: '+, -, *, /, ^', action: 'Basic arithmetic and exponentiation' },
  { keys: '( , )', action: 'Group sub-expressions' },
  { keys: 'Enter or =', action: 'Evaluate expression and log to tape' },
  { keys: 'Backspace', action: 'Delete character before cursor' },
  { keys: 'Escape', action: 'Clear current expression (AC)' },
  { keys: '!', action: 'Factorial operator (n!)' },
  { keys: '%', action: 'Percentage operator (/ 100)' },
  { keys: 'sin(, cos(, tan(', action: 'Type functions directly via keyboard' },
  { keys: 'sqrt(, ln(, log(', action: 'Type roots and logarithms directly' },
  { keys: 'pi, e, phi, ANS', action: 'Type mathematical constants & last answer' },
  { keys: 'Drag / Wheel', action: 'Pan and zoom inside the Function Grapher' },
];

export default function ReferenceDrawer({
  open,
  onClose,
  onInsertConstant,
}: ReferenceDrawerProps) {
  const [tab, setTab] = useState<'constants' | 'functions' | 'shortcuts'>('constants');

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Calibra Reference"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-slate-950/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-xl shadow-xl overflow-hidden flex flex-col max-h-[88vh] sm:max-h-[82vh] pb-safe sm:pb-0"
      >
        <div className="sm:hidden w-10 h-1 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mt-2.5 shrink-0" />

        <div className="px-4 sm:px-5 py-3 sm:py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              role="tablist"
              aria-label="Reference sections"
              className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800 overflow-x-auto max-w-full no-scrollbar"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'constants'}
                onClick={() => setTab('constants')}
                className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === 'constants'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Constants
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'functions'}
                onClick={() => setTab('functions')}
                className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === 'functions'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Functions
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'shortcuts'}
                onClick={() => setTab('shortcuts')}
                className={`min-h-[40px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  tab === 'shortcuts'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Shortcuts
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain calibra-scroll">
          {tab === 'constants' ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {PHYSICAL_CONSTANTS.map((item: PhysicalConstant) => (
                <div
                  key={item.token}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 sm:gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono font-semibold text-sm text-amber-600 dark:text-amber-400">
                        {item.symbol}
                      </span>
                      <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {item.name}
                      </span>
                    </div>
                    <div className="mt-0.5 text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 break-words">
                      <span>{item.value.toPrecision(10).replace(/\.?0+$/, '')}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{item.unit}</span>
                      <span className="mx-1.5" aria-hidden="true">
                        ·
                      </span>
                      <span>{item.category}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onInsertConstant(item.token);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Insert</span>
                  </button>
                </div>
              ))}
            </div>
          ) : tab === 'functions' ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {ADVANCED_FUNCTION_CATALOG.map((fn) => (
                <div
                  key={fn.name}
                  className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 sm:gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex items-baseline gap-2">
                      <span className="font-mono font-semibold text-sm text-amber-600 dark:text-amber-400">
                        {fn.signature}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        {fn.category}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                      {fn.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onInsertConstant(fn.insert);
                      onClose();
                    }}
                    className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-amber-500 hover:text-amber-700 dark:hover:text-amber-400 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Insert</span>
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {SHORTCUTS.map((sc) => (
                <div
                  key={sc.keys}
                  className="py-2.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-2 sm:gap-4"
                >
                  <span className="text-xs text-slate-600 dark:text-slate-300">
                    {sc.action}
                  </span>
                  <kbd className="px-2 py-1 text-xs font-mono font-medium bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-800 dark:text-slate-200 whitespace-nowrap shrink-0">
                    {sc.keys}
                  </kbd>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
