'use client';

import React, { useMemo, useState } from 'react';
import {
  Search,
  Pin,
  Copy,
  Check,
  Trash2,
  Download,
  Pencil,
  X,
  ArrowUpRight,
} from 'lucide-react';
import type {
  AdvancedHistoryEntry,
  AlgebraHistoryEntry,
  CalculationHistoryEntry,
  ConversionHistoryEntry,
  GeometryHistoryEntry,
  HistoryEntry,
  ProgrammerHistoryEntry,
  QuadraticHistoryEntry,
} from '@/lib/types';

type HistoryFilter =
  | 'all'
  | 'calculation'
  | 'algebra'
  | 'geometry'
  | 'programmer'
  | 'advanced'
  | 'conversion'
  | 'pinned';

interface HistoryLogProps {
  entries: HistoryEntry[];
  onLoadCalculation: (entry: CalculationHistoryEntry) => void;
  onInsertValue: (valueText: string) => void;
  onLoadConversion: (entry: ConversionHistoryEntry) => void;
  onLoadQuadratic: (entry: QuadraticHistoryEntry) => void;
  onLoadAlgebra: (entry: AlgebraHistoryEntry) => void;
  onLoadGeometry: (entry: GeometryHistoryEntry) => void;
  onLoadProgrammer: (entry: ProgrammerHistoryEntry) => void;
  onLoadAdvanced: (entry: AdvancedHistoryEntry) => void;
  onTogglePin: (id: string) => void;
  onUpdateNote: (id: string, note: string) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat(undefined, {
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ts));
  } catch {
    return '';
  }
}

export default function HistoryLog({
  entries,
  onLoadCalculation,
  onInsertValue,
  onLoadConversion,
  onLoadQuadratic,
  onLoadAlgebra,
  onLoadGeometry,
  onLoadProgrammer,
  onLoadAdvanced,
  onTogglePin,
  onUpdateNote,
  onDeleteEntry,
  onClearAll,
}: HistoryLogProps) {
  const [filter, setFilter] = useState<HistoryFilter>('all');
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((item) => {
      if (filter === 'calculation' && item.kind !== 'calculation') return false;
      if (filter === 'conversion' && item.kind !== 'conversion') return false;
      if (filter === 'algebra' && item.kind !== 'algebra' && item.kind !== 'quadratic') return false;
      if (filter === 'geometry' && item.kind !== 'geometry') return false;
      if (filter === 'programmer' && item.kind !== 'programmer') return false;
      if (filter === 'advanced' && item.kind !== 'advanced') return false;
      if (filter === 'pinned' && !item.pinned) return false;
      if (!q) return true;
      if (item.note && item.note.toLowerCase().includes(q)) return true;
      if (item.kind === 'calculation') {
        return (
          item.expression.toLowerCase().includes(q) ||
          item.result.toLowerCase().includes(q)
        );
      }
      if (item.kind === 'quadratic') {
        return (
          item.equationDisplay.toLowerCase().includes(q) ||
          item.rootsSummary.toLowerCase().includes(q) ||
          item.natureLabel.toLowerCase().includes(q)
        );
      }
      if (item.kind === 'algebra') {
        return (
          item.equationDisplay.toLowerCase().includes(q) ||
          item.solutionSummary.toLowerCase().includes(q) ||
          item.classification.toLowerCase().includes(q)
        );
      }
      if (item.kind === 'geometry') {
        return (
          item.shapeLabel.toLowerCase().includes(q) ||
          item.inputsSummary.toLowerCase().includes(q) ||
          item.primaryResult.toLowerCase().includes(q)
        );
      }
      if (item.kind === 'programmer') {
        return (
          item.expressionDisplay.toLowerCase().includes(q) ||
          item.resultSummary.toLowerCase().includes(q)
        );
      }
      if (item.kind === 'advanced') {
        return (
          item.expressionDisplay.toLowerCase().includes(q) ||
          item.resultSummary.toLowerCase().includes(q) ||
          item.subMode.toLowerCase().includes(q)
        );
      }
      return (
        item.categoryLabel.toLowerCase().includes(q) ||
        item.fromSymbol.toLowerCase().includes(q) ||
        item.toSymbol.toLowerCase().includes(q) ||
        item.fromValue.toLowerCase().includes(q) ||
        item.toValue.toLowerCase().includes(q)
      );
    });
  }, [entries, filter, query]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {
      // Clipboard API unavailable
    }
  };

  const handleExportTxt = () => {
    if (entries.length === 0) return;
    const lines = entries.map((item) => {
      const time = new Date(item.timestamp).toISOString();
      const notePart = item.note ? ` [${item.note}]` : '';
      if (item.kind === 'calculation') {
        return `${time} (${item.angleMode}) ${item.expression} = ${item.result}${notePart}`;
      }
      if (item.kind === 'quadratic') {
        return `${time} (Quadratic) ${item.equationDisplay} -> ${item.rootsSummary}${notePart}`;
      }
      if (item.kind === 'algebra') {
        return `${time} (${item.classification}) ${item.equationDisplay} -> ${item.solutionSummary}${notePart}`;
      }
      if (item.kind === 'geometry') {
        return `${time} (${item.shapeLabel}: ${item.inputsSummary}) -> ${item.primaryResult}${notePart}`;
      }
      if (item.kind === 'programmer') {
        return `${time} (Programming/${item.subMode}) ${item.expressionDisplay} -> ${item.resultSummary}${notePart}`;
      }
      if (item.kind === 'advanced') {
        return `${time} (Advanced/${item.subMode}) ${item.expressionDisplay} -> ${item.resultSummary}${notePart}`;
      }
      return `${time} (${item.categoryLabel}) ${item.fromValue} ${item.fromSymbol} = ${item.toValue} ${item.toSymbol}${notePart}`;
    });
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calibra-history-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const startEditNote = (entry: HistoryEntry) => {
    setEditingNoteId(entry.id);
    setNoteDraft(entry.note ?? '');
  };

  const commitNote = (id: string) => {
    onUpdateNote(id, noteDraft.trim());
    setEditingNoteId(null);
  };

  return (
    <aside
      aria-label="Calculation and conversion history log"
      className="flex flex-col h-full min-h-[360px] lg:min-h-[520px] lg:max-h-[calc(100vh-112px)] bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
    >
      {/* Header */}
      <div className="px-3.5 sm:px-4 pt-3.5 sm:pt-4 pb-3 border-b border-slate-200 dark:border-slate-800 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-baseline gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              History Tape
            </h2>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {entries.length} {entries.length === 1 ? 'entry' : 'entries'}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={handleExportTxt}
              disabled={entries.length === 0}
              title="Export history tape (.txt)"
              className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export</span>
            </button>

            {confirmClear ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onClearAll();
                    setConfirmClear(false);
                  }}
                  className="min-h-[40px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Confirm
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  className="min-h-[40px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                disabled={entries.length === 0}
                className="inline-flex items-center gap-1 min-h-[40px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-md transition-colors disabled:opacity-40 disabled:pointer-events-none whitespace-nowrap shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Filter segmented tabs */}
        <div
          role="tablist"
          aria-label="Filter history entries"
          className="grid grid-cols-4 sm:grid-cols-8 lg:grid-cols-4 gap-1 p-1 bg-slate-100 dark:bg-slate-900/90 rounded-lg"
        >
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'calculation', label: 'Calc' },
              { id: 'algebra', label: 'Alg' },
              { id: 'geometry', label: 'Geom' },
              { id: 'programmer', label: 'Prog' },
              { id: 'advanced', label: 'Adv' },
              { id: 'conversion', label: 'Units' },
              { id: 'pinned', label: 'Pin' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={filter === tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] lg:min-h-[30px] px-1.5 py-1 text-xs sm:text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search expressions, roots, notes..."
            aria-label="Search history tape"
            className="w-full min-h-[44px] sm:min-h-0 pl-8 pr-10 sm:pr-8 py-2 sm:py-1.5 text-base sm:text-xs bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/50 focus:border-amber-500"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 flex items-center justify-center absolute right-0 sm:right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Tape */}
      <div className="flex-1 overflow-y-auto calibra-scroll divide-y divide-slate-100 dark:divide-slate-800/80">
        {filteredEntries.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center px-6 py-16">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {entries.length === 0 ? 'No entries recorded yet' : 'No matching entries'}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-[240px]">
              {entries.length === 0
                ? 'Evaluate an expression, solve a quadratic, or log a conversion to build your tape.'
                : 'Adjust your search query or filter tab to inspect other records.'}
            </p>
          </div>
        ) : (
          filteredEntries.map((entry) => {
            const copyText =
              entry.kind === 'calculation'
                ? entry.result
                : entry.kind === 'quadratic'
                ? entry.rootsSummary
                : entry.kind === 'algebra'
                ? entry.solutionSummary
                : entry.kind === 'geometry'
                ? entry.primaryResult
                : entry.kind === 'programmer'
                ? entry.resultSummary
                : entry.kind === 'advanced'
                ? entry.resultSummary
                : `${entry.toValue} ${entry.toSymbol}`;

            return (
              <div
                key={entry.id}
                className="group px-4 py-3 hover:bg-slate-50/90 dark:hover:bg-slate-800/35 transition-colors"
              >
                {/* Unboxed metadata row (zero-pill discipline) */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                  <div className="flex items-center gap-1.5 truncate min-w-0">
                    <span>{formatTime(entry.timestamp)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">
                      {entry.kind === 'calculation'
                        ? `${entry.angleMode} · ${entry.notationMode}`
                        : entry.kind === 'quadratic'
                        ? 'Quadratic'
                        : entry.kind === 'algebra'
                        ? entry.classification
                        : entry.kind === 'geometry'
                        ? entry.shapeLabel
                        : entry.kind === 'programmer'
                        ? entry.subMode === 'bitwise'
                          ? 'Bitwise'
                          : 'Script'
                        : entry.kind === 'advanced'
                        ? entry.subMode === 'calculus'
                          ? 'Calculus'
                          : entry.subMode === 'complex'
                          ? 'Complex'
                          : entry.subMode === 'matrix'
                          ? 'Matrices'
                          : 'Statistics'
                        : `${entry.categoryLabel} Conversion`}
                    </span>
                    {entry.pinned && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-600 dark:text-amber-400 font-medium">
                          Pinned
                        </span>
                      </>
                    )}
                  </div>

                  {/* Row Actions */}
                  <div className="flex items-center gap-0.5 sm:gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                    <button
                      type="button"
                      onClick={() => startEditNote(entry)}
                      title="Add or edit note"
                      aria-label="Add or edit note"
                      className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 sm:p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
                    >
                      <Pencil className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onTogglePin(entry.id)}
                      title={entry.pinned ? 'Unpin entry' : 'Pin entry'}
                      aria-label={entry.pinned ? 'Unpin entry' : 'Pin entry'}
                      className={`min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 sm:p-1 rounded hover:bg-slate-200/60 dark:hover:bg-slate-700/60 ${
                        entry.pinned
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200'
                      }`}
                    >
                      <Pin className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy(entry.id, copyText)}
                      title="Copy result"
                      aria-label="Copy result"
                      className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 sm:p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
                    >
                      {copiedId === entry.id ? (
                        <Check className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteEntry(entry.id)}
                      title="Delete entry"
                      aria-label="Delete entry"
                      className="min-h-[36px] min-w-[36px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1.5 sm:p-1 rounded text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-slate-200/60 dark:hover:bg-slate-700/60"
                    >
                      <X className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                    </button>
                  </div>
                </div>

                {/* Main Entry Body */}
                {entry.kind === 'calculation' ? (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadCalculation(entry)}
                      title="Load expression into calculator"
                      className="w-full text-left font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 transition-colors break-all"
                    >
                      {entry.expression}
                    </button>
                    <div className="mt-0.5 flex items-baseline justify-between gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          onInsertValue(entry.rawValue.toString())
                        }
                        title="Insert result into current expression"
                        className="font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-slate-100 hover:text-amber-600 dark:hover:text-amber-400 transition-colors text-left truncate"
                      >
                        = {entry.result}
                      </button>
                      <button
                        type="button"
                        onClick={() => onLoadCalculation(entry)}
                        className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 shrink-0"
                      >
                        <span>Recall</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                ) : entry.kind === 'quadratic' ? (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadQuadratic(entry)}
                      title="Restore quadratic equation"
                      className="w-full text-left group/quad"
                    >
                      <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 group-hover/quad:text-amber-700 dark:group-hover/quad:text-amber-400 transition-colors truncate">
                        {entry.equationDisplay}
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {entry.rootsSummary}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 group-hover/quad:text-slate-700 dark:group-hover/quad:text-slate-200 shrink-0">
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  </div>
                ) : entry.kind === 'algebra' ? (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadAlgebra(entry)}
                      title="Restore algebraic equation"
                      className="w-full text-left group/alg"
                    >
                      <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 group-hover/alg:text-amber-700 dark:group-hover/alg:text-amber-400 transition-colors truncate">
                        {entry.equationDisplay}
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {entry.solutionSummary}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 group-hover/alg:text-slate-700 dark:group-hover/alg:text-slate-200 shrink-0">
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  </div>
                ) : entry.kind === 'geometry' ? (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadGeometry(entry)}
                      title="Open in Geometry Solver"
                      className="w-full text-left group/geom"
                    >
                      <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 group-hover/geom:text-amber-700 dark:group-hover/geom:text-amber-400 transition-colors truncate">
                        {entry.inputsSummary}
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {entry.primaryResult}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 group-hover/geom:text-slate-700 dark:group-hover/geom:text-slate-200 shrink-0">
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  </div>
                ) : entry.kind === 'programmer' ? (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadProgrammer(entry)}
                      title="Open in Programming Workbench"
                      className="w-full text-left group/prog"
                    >
                      <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 group-hover/prog:text-amber-700 dark:group-hover/prog:text-amber-400 transition-colors truncate">
                        {entry.expressionDisplay}
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {entry.resultSummary}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 group-hover/prog:text-slate-700 dark:group-hover/prog:text-slate-200 shrink-0">
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  </div>
                ) : entry.kind === 'advanced' ? (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadAdvanced(entry)}
                      title="Open in Advanced Functions Workbench"
                      className="w-full text-left group/adv"
                    >
                      <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 group-hover/adv:text-amber-700 dark:group-hover/adv:text-amber-400 transition-colors truncate">
                        {entry.expressionDisplay}
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {entry.resultSummary}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 group-hover/adv:text-slate-700 dark:group-hover/adv:text-slate-200 shrink-0">
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  </div>
                ) : (
                  <div className="mt-1.5">
                    <button
                      type="button"
                      onClick={() => onLoadConversion(entry)}
                      title="Restore conversion"
                      className="w-full text-left group/conv"
                    >
                      <div className="font-mono tabular-nums text-xs text-slate-600 dark:text-slate-400 group-hover/conv:text-amber-700 dark:group-hover/conv:text-amber-400 transition-colors">
                        {entry.fromValue} {entry.fromSymbol}
                      </div>
                      <div className="mt-0.5 flex items-baseline justify-between gap-2">
                        <span className="font-mono tabular-nums text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                          = {entry.toValue} {entry.toSymbol}
                        </span>
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-slate-400 group-hover/conv:text-slate-700 dark:group-hover/conv:text-slate-200 shrink-0">
                          <span>Open</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </span>
                      </div>
                    </button>
                  </div>
                )}

                {/* Inline Note Editor or Saved Note */}
                {editingNoteId === entry.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      commitNote(entry.id);
                    }}
                    className="mt-2 flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Add label (e.g. Beam load)"
                      autoFocus
                      className="flex-1 min-w-0 min-h-[40px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-base sm:text-xs bg-white dark:bg-slate-900 border border-amber-500 rounded text-slate-900 dark:text-slate-100 focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] sm:min-h-0 px-3 sm:px-2 py-1 text-xs font-medium bg-amber-600 text-white rounded hover:bg-amber-700 whitespace-nowrap shrink-0"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingNoteId(null)}
                      className="min-h-[40px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 whitespace-nowrap shrink-0"
                    >
                      Cancel
                    </button>
                  </form>
                ) : (
                  entry.note && (
                    <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-300 italic">
                      {entry.note}
                    </p>
                  )
                )}
              </div>
            );
          })
        )}
      </div>
    </aside>
  );
}
