'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  Copy,
  Check,
  Delete,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  ListOrdered,
  Sigma,
} from 'lucide-react';
import {
  ADVANCED_FUNCTION_CATALOG,
  approximateFraction,
  evaluateExpression,
  evaluateExpressionWithSteps,
  formatForInput,
  formatNumber,
  MathEvalError,
  PHYSICAL_CONSTANTS,
  tryPreviewExpression,
} from '@/lib/math-engine';
import type { AngleMode, NotationMode } from '@/lib/types';
import StepByStepPanel from './StepByStepPanel';

interface ScientificCalculatorProps {
  expression: string;
  onChangeExpression: (expr: string) => void;
  angleMode: AngleMode;
  onChangeAngleMode: (mode: AngleMode) => void;
  notationMode: NotationMode;
  onChangeNotationMode: (mode: NotationMode) => void;
  ansValue: number;
  onEvaluateSuccess: (payload: {
    expression: string;
    value: number;
    formatted: string;
  }) => void;
  onSendToConverter: (value: number) => void;
}

interface SciKey {
  label: string;
  shiftLabel?: string;
  insert: string;
  shiftInsert?: string;
  title: string;
  shiftTitle?: string;
}

const SCI_KEYS: SciKey[] = [
  {
    label: 'sin',
    shiftLabel: 'sin⁻¹',
    insert: 'sin(',
    shiftInsert: 'asin(',
    title: 'Sine',
    shiftTitle: 'Inverse Sine',
  },
  {
    label: 'cos',
    shiftLabel: 'cos⁻¹',
    insert: 'cos(',
    shiftInsert: 'acos(',
    title: 'Cosine',
    shiftTitle: 'Inverse Cosine',
  },
  {
    label: 'tan',
    shiftLabel: 'tan⁻¹',
    insert: 'tan(',
    shiftInsert: 'atan(',
    title: 'Tangent',
    shiftTitle: 'Inverse Tangent',
  },
  {
    label: 'π',
    shiftLabel: 'e',
    insert: 'π',
    shiftInsert: 'e',
    title: 'Pi (3.14159...)',
    shiftTitle: "Euler's Number (2.71828...)",
  },
  {
    label: 'x²',
    shiftLabel: 'x³',
    insert: '²',
    shiftInsert: '³',
    title: 'Square',
    shiftTitle: 'Cube',
  },
  {
    label: '√x',
    shiftLabel: '∛x',
    insert: 'sqrt(',
    shiftInsert: 'cbrt(',
    title: 'Square Root',
    shiftTitle: 'Cube Root',
  },
  {
    label: 'xʸ',
    shiftLabel: 'ʸ√x',
    insert: '^',
    shiftInsert: 'root(',
    title: 'Power (x^y)',
    shiftTitle: 'nth Root: root(x, n)',
  },
  {
    label: 'ln',
    shiftLabel: 'eˣ',
    insert: 'ln(',
    shiftInsert: 'exp(',
    title: 'Natural Logarithm',
    shiftTitle: 'Exponential e^x',
  },
  {
    label: 'log',
    shiftLabel: '10ˣ',
    insert: 'log10(',
    shiftInsert: '10^(',
    title: 'Base-10 Logarithm',
    shiftTitle: '10 to the power x',
  },
  {
    label: '1/x',
    shiftLabel: 'log₂',
    insert: '^(-1)',
    shiftInsert: 'log2(',
    title: 'Reciprocal',
    shiftTitle: 'Base-2 Logarithm',
  },
  {
    label: 'n!',
    shiftLabel: 'nPr',
    insert: '!',
    shiftInsert: 'nPr(',
    title: 'Factorial',
    shiftTitle: 'Permutations nPr(n, r)',
  },
  {
    label: '|x|',
    shiftLabel: 'nCr',
    insert: 'abs(',
    shiftInsert: 'nCr(',
    title: 'Absolute Value',
    shiftTitle: 'Combinations nCr(n, r)',
  },
  {
    label: '%',
    shiftLabel: 'mod',
    insert: '%',
    shiftInsert: ' mod ',
    title: 'Percent (/ 100)',
    shiftTitle: 'Modulo remainder',
  },
  {
    label: 'sinh',
    shiftLabel: 'sinh⁻¹',
    insert: 'sinh(',
    shiftInsert: 'asinh(',
    title: 'Hyperbolic Sine',
    shiftTitle: 'Inverse Hyperbolic Sine',
  },
  {
    label: 'cosh',
    shiftLabel: 'cosh⁻¹',
    insert: 'cosh(',
    shiftInsert: 'acosh(',
    title: 'Hyperbolic Cosine',
    shiftTitle: 'Inverse Hyperbolic Cosine',
  },
  {
    label: 'tanh',
    shiftLabel: 'tanh⁻¹',
    insert: 'tanh(',
    shiftInsert: 'atanh(',
    title: 'Hyperbolic Tangent',
    shiftTitle: 'Inverse Hyperbolic Tangent',
  },
  {
    label: '(',
    insert: '(',
    title: 'Open Parenthesis',
  },
  {
    label: ')',
    insert: ')',
    title: 'Close Parenthesis',
  },
  {
    label: ',',
    shiftLabel: 'gcd',
    insert: ', ',
    shiftInsert: 'gcd(',
    title: 'Argument Separator',
    shiftTitle: 'Greatest Common Divisor',
  },
  {
    label: 'EE',
    shiftLabel: 'φ',
    insert: 'E',
    shiftInsert: 'φ',
    title: 'Scientific Exponent (e.g. 1.5E-4)',
    shiftTitle: 'Golden Ratio (1.61803...)',
  },
];

export default function ScientificCalculator({
  expression,
  onChangeExpression,
  angleMode,
  onChangeAngleMode,
  notationMode,
  onChangeNotationMode,
  ansValue,
  onEvaluateSuccess,
  onSendToConverter,
}: ScientificCalculatorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isSecond, setIsSecond] = useState(false);
  const [showConstantsBar, setShowConstantsBar] = useState(false);
  const [showFunctionsBar, setShowFunctionsBar] = useState(false);
  const [showSteps, setShowSteps] = useState(true);
  const [showSciOnMobile, setShowSciOnMobile] = useState(true);
  const [memory, setMemory] = useState<number>(0);
  const [resultValue, setResultValue] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justEvaluated, setJustEvaluated] = useState(false);
  const [copied, setCopied] = useState(false);

  const livePreview = useMemo(() => {
    if (!expression.trim()) return null;
    return tryPreviewExpression(expression, angleMode, ansValue);
  }, [expression, angleMode, ansValue]);

  const stepTrace = useMemo(() => {
    const trimmed = expression.trim();
    if (!trimmed) return null;
    try {
      return evaluateExpressionWithSteps(trimmed, angleMode, ansValue);
    } catch {
      return null;
    }
  }, [expression, angleMode, ansValue]);

  const displayedNumber = useMemo(() => {
    if (errorMsg) return null;
    if (justEvaluated && resultValue !== null) return resultValue;
    if (resultValue !== null && !expression.trim()) return resultValue;
    return null;
  }, [errorMsg, justEvaluated, resultValue, expression]);

  const activeNumericForActions = useMemo(() => {
    if (displayedNumber !== null) return displayedNumber;
    if (livePreview !== null) return livePreview;
    return ansValue;
  }, [displayedNumber, livePreview, ansValue]);

  const fractionHint = useMemo(() => {
    const target = displayedNumber ?? livePreview;
    if (target === null) return null;
    return approximateFraction(target);
  }, [displayedNumber, livePreview]);

  function restoreFocusIfDesktop(input: HTMLInputElement | null, pos?: number) {
    if (!input) return;
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    if (isCoarsePointer && document.activeElement !== input) {
      return;
    }
    requestAnimationFrame(() => {
      if (!input.isConnected) return;
      input.focus();
      if (pos !== undefined) {
        try {
          input.setSelectionRange(pos, pos);
        } catch {
          // ignore selection errors
        }
      }
    });
  }

  function insertTokenAtCursor(token: string, replaceIfEvaluated = false) {
    setErrorMsg(null);
    const input = inputRef.current;

    if (justEvaluated && replaceIfEvaluated) {
      setJustEvaluated(false);
      onChangeExpression(token);
      restoreFocusIfDesktop(input, token.length);
      return;
    }

    if (justEvaluated) {
      setJustEvaluated(false);
    }

    if (!input) {
      onChangeExpression(expression + token);
      return;
    }

    const start = input.selectionStart ?? expression.length;
    const end = input.selectionEnd ?? expression.length;
    const next = expression.slice(0, start) + token + expression.slice(end);
    onChangeExpression(next);
    const nextPos = start + token.length;
    restoreFocusIfDesktop(input, nextPos);
  }

  function handleKeypadInsert(token: string, isDigitOrPrefix = false) {
    // If user just evaluated and types a digit or function/paren, start fresh;
    // if they type an operator (+, -, *, /, ^, !, %, ²), continue with ANS!
    const isBinaryOrPostfix =
      token === '+' ||
      token === '−' ||
      token === '×' ||
      token === '÷' ||
      token === '^' ||
      token === '!' ||
      token === '%' ||
      token === '²' ||
      token === '³' ||
      token === '^(-1)' ||
      token === ' mod ';

    if (justEvaluated && isBinaryOrPostfix && resultValue !== null) {
      const baseStr = formatForInput(resultValue);
      setJustEvaluated(false);
      setErrorMsg(null);
      const next = baseStr + token;
      onChangeExpression(next);
      restoreFocusIfDesktop(inputRef.current, next.length);
      return;
    }

    insertTokenAtCursor(token, isDigitOrPrefix);
  }

  function handleEvaluate() {
    const trimmed = expression.trim();
    if (!trimmed) return;
    try {
      const { value, normalizedExpression } = evaluateExpression(
        trimmed,
        angleMode,
        ansValue
      );
      const formatted = formatNumber(value, notationMode);
      setResultValue(value);
      setErrorMsg(null);
      setJustEvaluated(true);
      onEvaluateSuccess({
        expression: normalizedExpression,
        value,
        formatted,
      });
    } catch (err) {
      if (err instanceof MathEvalError) {
        setErrorMsg(err.message);
      } else {
        setErrorMsg('Invalid expression');
      }
    }
  }

  function handleBackspace() {
    setErrorMsg(null);
    setJustEvaluated(false);
    const input = inputRef.current;
    if (!input) {
      onChangeExpression(expression.slice(0, -1));
      return;
    }
    const start = input.selectionStart ?? expression.length;
    const end = input.selectionEnd ?? expression.length;
    if (start !== end) {
      const next = expression.slice(0, start) + expression.slice(end);
      onChangeExpression(next);
      restoreFocusIfDesktop(input, start);
      return;
    }
    if (start === 0) return;
    const next = expression.slice(0, start - 1) + expression.slice(start);
    onChangeExpression(next);
    restoreFocusIfDesktop(input, start - 1);
  }

  function handleClearAll() {
    onChangeExpression('');
    setResultValue(null);
    setErrorMsg(null);
    setJustEvaluated(false);
    restoreFocusIfDesktop(inputRef.current);
  }

  function handleClearEntry() {
    onChangeExpression('');
    setErrorMsg(null);
    setJustEvaluated(false);
    restoreFocusIfDesktop(inputRef.current);
  }

  function handleToggleSign() {
    setErrorMsg(null);
    if (!expression.trim()) {
      insertTokenAtCursor('-');
      return;
    }
    if (justEvaluated && resultValue !== null) {
      const negated = -resultValue;
      setResultValue(negated);
      onChangeExpression(formatForInput(negated));
      setJustEvaluated(false);
      return;
    }
    if (expression.startsWith('-(') && expression.endsWith(')')) {
      onChangeExpression(expression.slice(2, -1));
    } else if (expression.startsWith('-')) {
      onChangeExpression(expression.slice(1));
    } else {
      onChangeExpression(`-(${expression})`);
    }
  }

  function handleMemory(op: 'MC' | 'MR' | 'M+' | 'M-' | 'MS') {
    if (op === 'MC') {
      setMemory(0);
      return;
    }
    if (op === 'MR') {
      insertTokenAtCursor(formatForInput(memory), justEvaluated);
      return;
    }
    const current = livePreview ?? displayedNumber ?? 0;
    if (op === 'MS') setMemory(current);
    if (op === 'M+') setMemory((m) => m + current);
    if (op === 'M-') setMemory((m) => m - current);
  }

  async function handleCopyResult() {
    const valStr = formatNumber(activeNumericForActions, notationMode);
    try {
      await navigator.clipboard.writeText(valStr);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // ignore
    }
  }

  function handleInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter' || e.key === '=') {
      e.preventDefault();
      handleEvaluate();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      handleClearAll();
    }
  }

  return (
    <section
      aria-label="Scientific Calculator"
      className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-3 sm:p-5 space-y-3.5 sm:space-y-4"
    >
      {/* Instrument Control Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {/* Angle Unit Segmented Control */}
          <div
            role="group"
            aria-label="Angle mode"
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800"
          >
            {(['DEG', 'RAD', 'GRAD'] as AngleMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeAngleMode(mode)}
                className={`min-h-[40px] sm:min-h-0 px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  angleMode === mode
                    ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {/* Notation Mode Segmented Control */}
          <div
            role="group"
            aria-label="Number notation"
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 rounded-lg border border-slate-200/80 dark:border-slate-800"
          >
            {(['DEC', 'SCI', 'ENG'] as NotationMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => onChangeNotationMode(mode)}
                className={`min-h-[40px] sm:min-h-0 px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  notationMode === mode
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => setIsSecond((s) => !s)}
            aria-pressed={isSecond}
            className={`min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-mono font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              isSecond
                ? 'bg-amber-600 border-amber-600 text-white'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
            }`}
          >
            2nd
          </button>

          <button
            type="button"
            data-ui-only="true"
            onClick={() => setShowSteps((s) => !s)}
            aria-pressed={showSteps}
            className={`inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showSteps
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500/50 text-amber-800 dark:text-amber-300'
                : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <ListOrdered className="w-3.5 h-3.5" />
            <span>Steps</span>
          </button>

          <button
            type="button"
            data-ui-only="true"
            onClick={() => setShowFunctionsBar((f) => !f)}
            aria-expanded={showFunctionsBar}
            className={`inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              showFunctionsBar
                ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-500/50 text-amber-800 dark:text-amber-300'
                : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Sigma className="w-3.5 h-3.5" />
            <span>f(x)</span>
            {showFunctionsBar ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          <button
            type="button"
            data-ui-only="true"
            onClick={() => setShowConstantsBar((c) => !c)}
            aria-expanded={showConstantsBar}
            className="inline-flex items-center gap-1 min-h-[44px] sm:min-h-0 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <span>Constants</span>
            {showConstantsBar ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Collapsible Advanced Functions Strip */}
      {showFunctionsBar && (
        <div className="p-3 bg-slate-50 dark:bg-[#0D1119] border border-slate-200 dark:border-slate-800 rounded-lg space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            <span>Special, Probability, Hyperbolic+ & Discrete Functions</span>
            <span>Tap to insert at cursor</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-1.5">
            {ADVANCED_FUNCTION_CATALOG.map((fn) => (
              <button
                key={fn.name}
                type="button"
                onClick={() => handleKeypadInsert(fn.insert, false)}
                title={`${fn.signature} — ${fn.description}`}
                className="min-h-[44px] sm:min-h-0 flex flex-col justify-center items-start px-2.5 py-1.5 text-left rounded-md border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-500 transition-colors"
              >
                <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400 truncate w-full">
                  {fn.signature}
                </span>
                <span className="text-[10px] text-slate-500 dark:text-slate-400 truncate w-full">
                  {fn.category}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Collapsible Quick Physical Constants Strip */}
      {showConstantsBar && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-2.5 bg-slate-50 dark:bg-[#0D1119] border border-slate-200 dark:border-slate-800 rounded-lg">
          {PHYSICAL_CONSTANTS.map((c) => (
            <button
              key={c.token}
              type="button"
              onClick={() => handleKeypadInsert(c.token, true)}
              title={`${c.name} (${c.value} ${c.unit})`}
              className="min-h-[44px] sm:min-h-0 flex items-center justify-between px-2.5 py-1.5 text-left rounded-md border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-500 transition-colors"
            >
              <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-400">
                {c.symbol}
              </span>
              <span className="font-mono text-[11px] tabular-nums text-slate-500 dark:text-slate-400 truncate ml-2">
                {c.value.toExponential(2)}
              </span>
            </button>
          ))}
        </div>
      )}

      {/* Precision Readout Display */}
      <div className="bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2.5">
        {/* Top unboxed telemetry metadata */}
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-1.5 truncate">
            <span>{angleMode}</span>
            <span aria-hidden="true">·</span>
            <span>{notationMode}</span>
            <span aria-hidden="true">·</span>
            <span>ANS {formatNumber(ansValue, notationMode)}</span>
            {memory !== 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-amber-600 dark:text-amber-400 font-medium">
                  MEM {formatNumber(memory, notationMode)}
                </span>
              </>
            )}
          </div>
          {fractionHint && !errorMsg && (
            <span className="text-slate-500 dark:text-slate-400 shrink-0">
              ≈ {fractionHint}
            </span>
          )}
        </div>

        {/* Editable Expression Field */}
        <div>
          <input
            ref={inputRef}
            type="text"
            value={expression}
            onChange={(e) => {
              setErrorMsg(null);
              setJustEvaluated(false);
              onChangeExpression(e.target.value);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="0"
            aria-label="Mathematical expression input"
            spellCheck={false}
            autoComplete="off"
            className="w-full bg-transparent text-right font-mono tabular-nums text-lg sm:text-xl text-slate-800 dark:text-slate-200 placeholder:text-slate-400 dark:placeholder:text-slate-600 focus:outline-none"
          />
        </div>

        {/* Primary Result / Live Preview / Error */}
        <div className="pt-1 border-t border-slate-200/80 dark:border-slate-800/80 flex items-end justify-between gap-2 sm:gap-3 min-h-[48px]">
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              data-ui-only="true"
              onClick={handleCopyResult}
              title="Copy result"
              className="inline-flex items-center justify-center gap-1 min-h-[44px] sm:min-h-0 px-2.5 sm:px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => onSendToConverter(activeNumericForActions)}
              title="Send current value to Unit Converter"
              className="inline-flex items-center justify-center gap-1 min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 px-2 py-1 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-amber-700 dark:hover:text-amber-400 hover:bg-slate-200/70 dark:hover:bg-slate-800 rounded transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowRightLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Convert</span>
            </button>
          </div>

          <div className="text-right min-w-0 flex-1 overflow-x-auto no-scrollbar">
            {errorMsg ? (
              <p
                role="alert"
                className="font-mono text-sm sm:text-base font-medium text-rose-600 dark:text-rose-400"
              >
                {errorMsg}
              </p>
            ) : displayedNumber !== null ? (
              <p className="font-mono tabular-nums text-2xl sm:text-4xl font-semibold text-slate-900 dark:text-slate-50 whitespace-nowrap">
                {formatNumber(displayedNumber, notationMode)}
              </p>
            ) : livePreview !== null ? (
              <p className="font-mono tabular-nums text-xl sm:text-2xl font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
                = {formatNumber(livePreview, notationMode)}
              </p>
            ) : (
              <p className="font-mono tabular-nums text-2xl sm:text-4xl font-semibold text-slate-300 dark:text-slate-700">
                0
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Memory Register Row */}
      <div className="grid grid-cols-6 gap-1.5">
        {(
          [
            { id: 'MC', title: 'Memory Clear' },
            { id: 'MR', title: 'Memory Recall' },
            { id: 'M+', title: 'Memory Add' },
            { id: 'M-', title: 'Memory Subtract' },
            { id: 'MS', title: 'Memory Store' },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => handleMemory(m.id)}
            title={m.title}
            className="min-h-[44px] sm:min-h-0 sm:h-9 text-xs font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-all"
          >
            {m.id}
          </button>
        ))}
        <button
          type="button"
          onClick={() => handleKeypadInsert('ANS', true)}
          title="Insert previous answer (ANS)"
          className="min-h-[44px] sm:min-h-0 sm:h-9 text-xs font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-amber-700 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-slate-800 active:scale-[0.98] transition-all"
        >
          ANS
        </button>
      </div>

      {/* Mobile Toggle for Scientific Keys */}
      <button
        type="button"
        data-ui-only="true"
        onClick={() => setShowSciOnMobile((v) => !v)}
        aria-expanded={showSciOnMobile}
        className="w-full flex md:hidden items-center justify-between min-h-[44px] px-3 rounded-lg border border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/50 text-xs font-medium"
      >
        <span className="text-slate-600 dark:text-slate-300">
          Scientific Functions
        </span>
        <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
          <span>{showSciOnMobile ? 'Hide' : 'Show'}</span>
          {showSciOnMobile ? (
            <ChevronUp className="w-3.5 h-3.5" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5" />
          )}
        </span>
      </button>

      {/* Main Ergonomic Keypad Grid: 5-col Scientific + 4-col Numeric/Operators */}
      <div className="grid grid-cols-1 md:grid-cols-9 gap-3">
        {/* Scientific Matrix (5 cols on md+) */}
        <div
          className={`${
            showSciOnMobile ? 'grid' : 'hidden md:grid'
          } md:col-span-5 grid-cols-5 gap-1.5`}
        >
          {SCI_KEYS.map((k) => {
            const label = isSecond && k.shiftLabel ? k.shiftLabel : k.label;
            const insert = isSecond && k.shiftInsert ? k.shiftInsert : k.insert;
            const title = isSecond && k.shiftTitle ? k.shiftTitle : k.title;
            return (
              <button
                key={k.label}
                type="button"
                title={title}
                onClick={() => handleKeypadInsert(insert, false)}
                className={`min-h-[46px] px-1 sm:px-1.5 text-[11px] sm:text-[13px] font-mono font-medium rounded-lg border transition-all active:scale-[0.98] whitespace-nowrap overflow-hidden text-ellipsis focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                  isSecond && k.shiftLabel
                    ? 'border-amber-500/40 bg-amber-50/70 dark:bg-amber-950/25 text-amber-800 dark:text-amber-300 hover:bg-amber-100/80 dark:hover:bg-amber-950/40'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#171D29] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2636]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Standard Numeric & Arithmetic Pad (4 cols on md+) */}
        <div className="md:col-span-4 grid grid-cols-4 gap-1.5">
          {/* Row 1 */}
          <button
            type="button"
            onClick={handleClearAll}
            title="All Clear (Esc)"
            className="min-h-[48px] text-sm font-mono font-semibold rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-950/50 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            AC
          </button>
          <button
            type="button"
            onClick={handleClearEntry}
            title="Clear Entry"
            className="min-h-[48px] text-sm font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-800 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            CE
          </button>
          <button
            type="button"
            onClick={handleBackspace}
            title="Backspace"
            aria-label="Backspace"
            className="min-h-[48px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200/80 dark:hover:bg-slate-800 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <Delete className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => handleKeypadInsert('÷')}
            aria-label="Divide"
            className="min-h-[48px] text-lg font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#1C2331] text-amber-700 dark:text-amber-400 hover:bg-slate-200/80 dark:hover:bg-[#242D3F] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            ÷
          </button>

          {/* Row 2 */}
          {['7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeypadInsert(digit, true)}
              className="min-h-[48px] text-base font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#212A3B] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleKeypadInsert('×')}
            aria-label="Multiply"
            className="min-h-[48px] text-lg font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#1C2331] text-amber-700 dark:text-amber-400 hover:bg-slate-200/80 dark:hover:bg-[#242D3F] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            ×
          </button>

          {/* Row 3 */}
          {['4', '5', '6'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeypadInsert(digit, true)}
              className="min-h-[48px] text-base font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#212A3B] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleKeypadInsert('−')}
            aria-label="Subtract"
            className="min-h-[48px] text-lg font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#1C2331] text-amber-700 dark:text-amber-400 hover:bg-slate-200/80 dark:hover:bg-[#242D3F] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            −
          </button>

          {/* Row 4 */}
          {['1', '2', '3'].map((digit) => (
            <button
              key={digit}
              type="button"
              onClick={() => handleKeypadInsert(digit, true)}
              className="min-h-[48px] text-base font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#212A3B] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleKeypadInsert('+')}
            aria-label="Add"
            className="min-h-[48px] text-lg font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#1C2331] text-amber-700 dark:text-amber-400 hover:bg-slate-200/80 dark:hover:bg-[#242D3F] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            +
          </button>

          {/* Row 5 */}
          <button
            type="button"
            onClick={handleToggleSign}
            aria-label="Toggle sign"
            className="min-h-[48px] text-sm font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-[#212A3B] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            ±
          </button>
          <button
            type="button"
            onClick={() => handleKeypadInsert('0', true)}
            className="min-h-[48px] text-base font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#212A3B] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            0
          </button>
          <button
            type="button"
            onClick={() => handleKeypadInsert('.', true)}
            aria-label="Decimal point"
            className="min-h-[48px] text-base font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-[#212A3B] active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            .
          </button>
          <button
            type="button"
            onClick={handleEvaluate}
            aria-label="Equals"
            className="min-h-[48px] text-lg font-mono font-bold rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 active:scale-[0.98] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-[#121721]"
          >
            =
          </button>
        </div>
      </div>

      {/* Step-by-Step Evaluation Panel */}
      {showSteps && stepTrace && stepTrace.steps.length > 0 && !errorMsg && (
        <StepByStepPanel
          title="Step-by-Step Evaluation"
          steps={stepTrace.steps}
        />
      )}
    </section>
  );
}
