'use client';

import React, { useMemo, useState } from 'react';
import {
  Binary,
  BookmarkPlus,
  Calculator,
  Check,
  Code2,
  Copy,
  Delete,
  Play,
  RotateCcw,
} from 'lucide-react';
import {
  evaluateProgrammerExpression,
  formatProgrammerFormats,
  type RadixBase,
  type WordWidth,
} from '@/lib/programmer';
import { runMathScript } from '@/lib/script-engine';
import StepByStepPanel from './StepByStepPanel';

interface ProgrammerWorkbenchProps {
  onLogProgrammer: (payload: {
    subMode: 'bitwise' | 'script';
    expressionDisplay: string;
    resultSummary: string;
    numericValue?: number;
  }) => void;
  onSendToCalculator: (value: number) => void;
}

const BITWISE_PRESETS: Array<{ label: string; expr: string; radix: RadixBase; width: WordWidth }> = [
  { label: 'Mask Low Byte', expr: '0x12AB & 0x00FF', radix: 10, width: 16 },
  { label: 'Bit Shift', expr: '(1 << 8) - 1', radix: 10, width: 16 },
  { label: 'XOR Toggle', expr: '0b10101100 ^ 0b11110000', radix: 2, width: 8 },
  { label: 'Rotate 32-bit', expr: 'rol(0x12345678, 8)', radix: 16, width: 32 },
  { label: 'Popcount', expr: 'popcount(0xDEAD)', radix: 10, width: 16 },
];

const SCRIPT_PRESETS: Array<{ label: string; code: string }> = [
  {
    label: 'Fibonacci',
    code: `fn fib(n) {
  let a = 0
  let b = 1
  for i in 1..n {
    let next = a + b
    a = b
    b = next
  }
  return a
}

for k in 0..7 {
  print("fib(" + k + ") =", fib(k))
}
fib(10)`,
  },
  {
    label: 'Newton √N',
    code: `let n = 42
let guess = n / 2

for step in 1..6 {
  guess = 0.5 * (guess + n / guess)
  print("iter", step, "=", guess)
}

guess`,
  },
  {
    label: 'Bitmask Flags',
    code: `let READ = 1 << 0
let WRITE = 1 << 1
let EXEC = 1 << 2

let perms = READ | WRITE
print("Permissions bin:", bin(perms))
print("Has WRITE:", (perms & WRITE) != 0)
print("Has EXEC:", (perms & EXEC) != 0)

perms = perms | EXEC
print("Updated hex:", hex(perms))
perms`,
  },
  {
    label: 'Compound Growth',
    code: `let principal = 10000
let rate = 0.07
let balance = principal

for yr in 1..5 {
  balance = balance * (1 + rate)
  print("Year", yr, "=", round(balance * 100) / 100)
}

balance`,
  },
];

const HEX_DIGITS = ['A', 'B', 'C', 'D', 'E', 'F'] as const;

export default function ProgrammerWorkbench({
  onLogProgrammer,
  onSendToCalculator,
}: ProgrammerWorkbenchProps) {
  const [subMode, setSubMode] = useState<'bitwise' | 'script'>('bitwise');

  // Bitwise state
  const [wordWidth, setWordWidth] = useState<WordWidth>(32);
  const [signed, setSigned] = useState<boolean>(true);
  const [radix, setRadix] = useState<RadixBase>(10);
  const [progExpr, setProgExpr] = useState<string>('0x12AB & 0x00FF');

  // Script state
  const [scriptSource, setScriptSource] = useState<string>(SCRIPT_PRESETS[0].code);
  const [executedSource, setExecutedSource] = useState<string>(SCRIPT_PRESETS[0].code);

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);

  const bitwiseOutcome = useMemo(() => {
    try {
      return {
        result: evaluateProgrammerExpression(progExpr, radix, wordWidth, signed),
        error: null as string | null,
      };
    } catch (err) {
      return {
        result: null,
        error: err instanceof Error ? err.message : 'Invalid bitwise expression',
      };
    }
  }, [progExpr, radix, wordWidth, signed]);

  const fallbackZero = useMemo(
    () => formatProgrammerFormats(BigInt(0), wordWidth, signed),
    [wordWidth, signed]
  );

  const activeFormats = bitwiseOutcome.result ?? fallbackZero;

  const scriptOutcome = useMemo(() => runMathScript(executedSource), [executedSource]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1500);
    } catch {
      // ignore
    }
  };

  const handleSwitchRadix = (nextRadix: RadixBase) => {
    setRadix(nextRadix);
    if (bitwiseOutcome.result) {
      const r = bitwiseOutcome.result;
      if (nextRadix === 16) setProgExpr(`0x${r.hex}`);
      else if (nextRadix === 10) setProgExpr(r.dec);
      else if (nextRadix === 8) setProgExpr(`0o${r.oct}`);
      else setProgExpr(`0b${r.bin}`);
    }
  };

  const handleToggleBit = (bitIndexFromLsb: number) => {
    const baseVal = bitwiseOutcome.result ? bitwiseOutcome.result.unsignedBig : BigInt(0);
    const toggled = baseVal ^ (BigInt(1) << BigInt(bitIndexFromLsb));
    const nextFormats = formatProgrammerFormats(toggled, wordWidth, signed);
    if (radix === 16) setProgExpr(`0x${nextFormats.hex}`);
    else if (radix === 10) setProgExpr(nextFormats.dec);
    else if (radix === 8) setProgExpr(`0o${nextFormats.oct}`);
    else setProgExpr(`0b${nextFormats.bin}`);
  };

  const isDigitEnabled = (d: string): boolean => {
    if (radix === 16) return true;
    const code = d.charCodeAt(0);
    if (code >= 65 && code <= 70) return false; // A-F only in hex
    const n = Number(d);
    if (radix === 2) return n <= 1;
    if (radix === 8) return n <= 7;
    return true;
  };

  const handleLogBitwise = () => {
    if (!bitwiseOutcome.result) return;
    const r = bitwiseOutcome.result;
    const numVal = Number(r.displayValue);
    onLogProgrammer({
      subMode: 'bitwise',
      expressionDisplay: `${progExpr.trim()} (${wordWidth}-bit)`,
      resultSummary: `${r.dec} · 0x${r.hex}`,
      numericValue: Number.isSafeInteger(numVal) ? numVal : undefined,
    });
    setLogged(true);
    setTimeout(() => setLogged(false), 1500);
  };

  const handleLogScript = () => {
    if (scriptOutcome.error) return;
    const summary =
      scriptOutcome.finalValue !== null
        ? `Result: ${scriptOutcome.finalValue}`
        : scriptOutcome.output[scriptOutcome.output.length - 1] ?? 'Executed';
    const firstLine =
      executedSource
        .split('\n')
        .map((l) => l.trim())
        .find((l) => l.length > 0 && !l.startsWith('//')) ?? 'Math Script';
    onLogProgrammer({
      subMode: 'script',
      expressionDisplay: firstLine.slice(0, 64),
      resultSummary: summary,
      numericValue: scriptOutcome.numericValue ?? undefined,
    });
    setLogged(true);
    setTimeout(() => setLogged(false), 1500);
  };

  // Group MSB->LSB bits into 4-bit nibbles (e.g., 8 nibbles = 32 bits)
  const nibbleGroups = useMemo(() => {
    const groups: Array<{ startBit: number; bits: number[] }> = [];
    for (let i = 0; i < activeFormats.bits.length; i += 4) {
      groups.push({
        startBit: wordWidth - 1 - i,
        bits: activeFormats.bits.slice(i, i + 4),
      });
    }
    return groups;
  }, [activeFormats.bits, wordWidth]);

  return (
    <div className="space-y-4">
      {/* Sub-mode switcher */}
      <div className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Programming tools"
          className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-full overflow-x-auto no-scrollbar"
        >
          <button
            type="button"
            data-ui-only="true"
            role="tab"
            aria-selected={subMode === 'bitwise'}
            onClick={() => setSubMode('bitwise')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subMode === 'bitwise'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Binary className="w-3.5 h-3.5" />
            <span>Bitwise & Radix</span>
          </button>
          <button
            type="button"
            data-ui-only="true"
            role="tab"
            aria-selected={subMode === 'script'}
            onClick={() => setSubMode('script')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              subMode === 'script'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Script Console</span>
          </button>
        </div>

        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          {subMode === 'bitwise'
            ? `${wordWidth}-bit ${signed ? 'Signed' : 'Unsigned'} · Base-${radix}`
            : 'Safe math & algorithm runner with variable watch'}
        </span>
      </div>

      {/* Mode 1: Bitwise & Base Converter */}
      {subMode === 'bitwise' && (
        <section
          aria-label="Programmer Bitwise Calculator"
          className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
        >
          {/* Instrument Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 max-w-full">
              {/* Word width */}
              <div
                role="group"
                aria-label="Word width"
                className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-full overflow-x-auto no-scrollbar"
              >
                {(
                  [
                    { w: 64, label: 'QWORD 64' },
                    { w: 32, label: 'DWORD 32' },
                    { w: 16, label: 'WORD 16' },
                    { w: 8, label: 'BYTE 8' },
                  ] as const
                ).map(({ w, label }) => (
                  <button
                    key={w}
                    type="button"
                    onClick={() => setWordWidth(w)}
                    className={`px-2.5 py-1 min-h-[44px] sm:min-h-0 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      wordWidth === w
                        ? 'bg-white dark:bg-slate-800 text-amber-700 dark:text-amber-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Signedness */}
              <div
                role="group"
                aria-label="Signedness"
                className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-full overflow-x-auto no-scrollbar"
              >
                <button
                  type="button"
                  onClick={() => setSigned(true)}
                  className={`px-2.5 py-1 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    signed
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Signed
                </button>
                <button
                  type="button"
                  onClick={() => setSigned(false)}
                  className={`px-2.5 py-1 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    !signed
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Unsigned
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {bitwiseOutcome.result && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      const n = Number(bitwiseOutcome.result!.displayValue);
                      if (Number.isFinite(n)) onSendToCalculator(n);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0"
                  >
                    <Calculator className="w-3.5 h-3.5" />
                    <span>Use in Calculator</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleLogBitwise}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap shrink-0"
                  >
                    {logged ? <Check className="w-3.5 h-3.5" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                    <span>{logged ? 'Logged' : 'Log'}</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Presets */}
          <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
            {BITWISE_PRESETS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setWordWidth(p.width);
                  setRadix(p.radix);
                  setProgExpr(p.expr);
                }}
                className="px-2.5 py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Expression Display & Radix Readout */}
          <div className="p-4 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-2">
                <span>{wordWidth}-bit</span>
                <span aria-hidden="true">·</span>
                <span>Popcount {activeFormats.popcount}</span>
                <span aria-hidden="true">·</span>
                <span>ASCII {activeFormats.asciiPreview}</span>
              </div>
              <button
                type="button"
                onClick={() => setProgExpr('0')}
                className="min-h-[36px] sm:min-h-0 px-2 sm:px-0 text-slate-500 hover:text-slate-900 dark:hover:text-slate-200"
              >
                Clear
              </button>
            </div>

            <input
              type="text"
              value={progExpr}
              onChange={(e) => setProgExpr(e.target.value)}
              placeholder="0xFF & 0x0F"
              aria-label="Programmer bitwise expression"
              spellCheck={false}
              autoComplete="off"
              className="w-full bg-transparent text-right font-mono tabular-nums text-xl sm:text-2xl font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
            />

            {bitwiseOutcome.error ? (
              <p role="alert" className="text-right font-mono text-xs text-rose-600 dark:text-rose-400">
                {bitwiseOutcome.error}
              </p>
            ) : (
              <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 space-y-1">
                {(
                  [
                    { b: 16 as RadixBase, label: 'HEX', val: activeFormats.hex, copyVal: `0x${activeFormats.hex}` },
                    { b: 10 as RadixBase, label: 'DEC', val: activeFormats.dec, copyVal: activeFormats.dec },
                    { b: 8 as RadixBase, label: 'OCT', val: activeFormats.oct, copyVal: `0o${activeFormats.oct}` },
                    { b: 2 as RadixBase, label: 'BIN', val: activeFormats.binGrouped, copyVal: `0b${activeFormats.bin}` },
                  ] as const
                ).map((row) => {
                  const active = radix === row.b;
                  return (
                    <div
                      key={row.label}
                      className={`flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md transition-colors ${
                        active
                          ? 'bg-amber-50/90 dark:bg-amber-950/30 border border-amber-500/40'
                          : 'hover:bg-slate-200/50 dark:hover:bg-slate-800/50 border border-transparent'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleSwitchRadix(row.b)}
                        className="flex-1 min-h-[40px] sm:min-h-0 flex items-baseline gap-3 text-left min-w-0 py-1 sm:py-0"
                      >
                        <span
                          className={`w-9 text-xs font-mono font-semibold shrink-0 ${
                            active
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {row.label}
                        </span>
                        <span className="font-mono tabular-nums text-xs sm:text-sm font-semibold text-slate-900 dark:text-slate-100 break-all">
                          {row.val}
                        </span>
                      </button>

                      <button
                        type="button"
                        data-ui-only="true"
                        onClick={() => handleCopy(row.label, row.copyVal)}
                        title={`Copy ${row.label}`}
                        aria-label={`Copy ${row.label}`}
                        className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1 rounded text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 shrink-0"
                      >
                        {copiedKey === row.label ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Interactive Bit-Flip Register Grid */}
          <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0D1119] space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
              <span className="font-semibold text-slate-700 dark:text-slate-300">
                Bit Register Inspector
              </span>
              <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                Tap any bit (MSB {wordWidth - 1} → LSB 0) to toggle
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {nibbleGroups.map((grp) => (
                <div
                  key={grp.startBit}
                  className="p-1.5 rounded border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-[#121721]"
                >
                  <div className="flex items-center justify-between px-1 mb-1 text-[10px] font-mono text-slate-400">
                    <span>{grp.startBit}</span>
                    <span>{grp.startBit - 3}</span>
                  </div>
                  <div className="grid grid-cols-4 gap-1">
                    {grp.bits.map((bitVal, idx) => {
                      const bitPos = grp.startBit - idx;
                      return (
                        <button
                          key={bitPos}
                          type="button"
                          onClick={() => handleToggleBit(bitPos)}
                          title={`Toggle bit ${bitPos}`}
                          className={`h-10 sm:h-7 font-mono text-xs font-semibold rounded transition-colors ${
                            bitVal === 1
                              ? 'bg-amber-600 text-white dark:bg-amber-500 dark:text-slate-950'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                          }`}
                        >
                          {bitVal}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Programmer Keypad */}
          <div className="grid grid-cols-1 md:grid-cols-9 gap-3">
            {/* Hex & Bitwise Operations (5 cols) */}
            <div className="md:col-span-5 grid grid-cols-4 gap-1.5">
              {HEX_DIGITS.map((d) => {
                const enabled = isDigitEnabled(d);
                return (
                  <button
                    key={d}
                    type="button"
                    disabled={!enabled}
                    onClick={() => setProgExpr((p) => (p === '0' ? d : p + d))}
                    className="min-h-[44px] sm:min-h-[42px] text-sm font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#171D29] text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2636] disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    {d}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setProgExpr((p) => (p === '0' ? '0x' : p + '0x'))}
                className="min-h-[44px] sm:min-h-[42px] text-xs font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#171D29] text-amber-700 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-[#1E2636]"
              >
                0x
              </button>
              <button
                type="button"
                onClick={() => setProgExpr((p) => (p === '0' ? '0b' : p + '0b'))}
                className="min-h-[44px] sm:min-h-[42px] text-xs font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#171D29] text-amber-700 dark:text-amber-400 hover:bg-slate-100 dark:hover:bg-[#1E2636]"
              >
                0b
              </button>

              {(
                [
                  { label: 'AND', insert: ' & ' },
                  { label: 'OR', insert: ' | ' },
                  { label: 'XOR', insert: ' ^ ' },
                  { label: 'NOT', insert: '~(' },
                  { label: '<<', insert: ' << ' },
                  { label: '>>', insert: ' >> ' },
                  { label: '>>>', insert: ' >>> ' },
                  { label: 'MOD', insert: ' % ' },
                  { label: 'ROL', insert: 'rol(' },
                  { label: 'ROR', insert: 'ror(' },
                  { label: 'POPCNT', insert: 'popcount(' },
                  { label: 'CLZ', insert: 'clz(' },
                ] as const
              ).map((op) => (
                <button
                  key={op.label}
                  type="button"
                  onClick={() =>
                    setProgExpr((p) => (p === '0' && !op.insert.startsWith(' ') ? op.insert : p + op.insert))
                  }
                  className="min-h-[44px] sm:min-h-[42px] text-xs font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#171D29] text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#1E2636] transition-colors"
                >
                  {op.label}
                </button>
              ))}
            </div>

            {/* Numeric & Arithmetic Pad (4 cols) */}
            <div className="md:col-span-4 grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={() => setProgExpr('0')}
                className="min-h-[48px] sm:min-h-[44px] text-sm font-mono font-semibold rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/30 text-rose-700 dark:text-rose-300"
              >
                AC
              </button>
              <button
                type="button"
                onClick={() => setProgExpr((p) => p + '(')}
                className="min-h-[48px] sm:min-h-[44px] text-sm font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200"
              >
                (
              </button>
              <button
                type="button"
                onClick={() => setProgExpr((p) => p + ')')}
                className="min-h-[48px] sm:min-h-[44px] text-sm font-mono font-medium rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200"
              >
                )
              </button>
              <button
                type="button"
                onClick={() =>
                  setProgExpr((p) => (p.length <= 1 ? '0' : p.slice(0, -1)))
                }
                aria-label="Backspace"
                className="min-h-[48px] sm:min-h-[44px] flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200"
              >
                <Delete className="w-4 h-4" />
              </button>

              {['7', '8', '9', '/'].map((k) => {
                const isOp = k === '/';
                const enabled = isOp || isDigitEnabled(k);
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={!enabled}
                    onClick={() =>
                      setProgExpr((p) =>
                        isOp ? p + ' / ' : p === '0' ? k : p + k
                      )
                    }
                    className={`min-h-[48px] sm:min-h-[44px] font-mono font-semibold rounded-lg border transition-colors disabled:opacity-30 disabled:pointer-events-none ${
                      isOp
                        ? 'text-base border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#1C2331] text-amber-700 dark:text-amber-400'
                        : 'text-sm border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {k === '/' ? '÷' : k}
                  </button>
                );
              })}

              {['4', '5', '6', '*'].map((k) => {
                const isOp = k === '*';
                const enabled = isOp || isDigitEnabled(k);
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={!enabled}
                    onClick={() =>
                      setProgExpr((p) =>
                        isOp ? p + ' * ' : p === '0' ? k : p + k
                      )
                    }
                    className={`min-h-[48px] sm:min-h-[44px] font-mono font-semibold rounded-lg border transition-colors disabled:opacity-30 disabled:pointer-events-none ${
                      isOp
                        ? 'text-base border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#1C2331] text-amber-700 dark:text-amber-400'
                        : 'text-sm border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {k === '*' ? '×' : k}
                  </button>
                );
              })}

              {['1', '2', '3', '-'].map((k) => {
                const isOp = k === '-';
                const enabled = isOp || isDigitEnabled(k);
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={!enabled}
                    onClick={() =>
                      setProgExpr((p) =>
                        isOp ? p + ' - ' : p === '0' ? k : p + k
                      )
                    }
                    className={`min-h-[48px] sm:min-h-[44px] font-mono font-semibold rounded-lg border transition-colors disabled:opacity-30 disabled:pointer-events-none ${
                      isOp
                        ? 'text-base border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#1C2331] text-amber-700 dark:text-amber-400'
                        : 'text-sm border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {k === '-' ? '−' : k}
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setProgExpr((p) => p + ', ')}
                className="min-h-[48px] sm:min-h-[44px] text-sm font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-700 dark:text-slate-200"
              >
                ,
              </button>
              <button
                type="button"
                onClick={() => setProgExpr((p) => (p === '0' ? '0' : p + '0'))}
                className="min-h-[48px] sm:min-h-[44px] text-sm font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#19202D] text-slate-900 dark:text-slate-100"
              >
                0
              </button>
              <button
                type="button"
                onClick={() => {
                  if (bitwiseOutcome.result) {
                    setProgExpr(
                      radix === 16
                        ? `0x${bitwiseOutcome.result.hex}`
                        : radix === 8
                        ? `0o${bitwiseOutcome.result.oct}`
                        : radix === 2
                        ? `0b${bitwiseOutcome.result.bin}`
                        : bitwiseOutcome.result.dec
                    );
                  }
                }}
                className="min-h-[48px] sm:min-h-[44px] text-sm font-mono font-bold rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950"
              >
                =
              </button>
              <button
                type="button"
                onClick={() => setProgExpr((p) => p + ' + ')}
                className="min-h-[48px] sm:min-h-[44px] text-base font-mono font-semibold rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-[#1C2331] text-amber-700 dark:text-amber-400"
              >
                +
              </button>
            </div>
          </div>

          {/* Step-by-Step Bitwise Trace */}
          {bitwiseOutcome.result && (
            <StepByStepPanel
              title="Step-by-Step Bitwise & Radix Trace"
              steps={bitwiseOutcome.result.steps}
            />
          )}
        </section>
      )}

      {/* Mode 2: Script Console */}
      {subMode === 'script' && (
        <section
          aria-label="Math Scripting Console"
          className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4"
        >
          {/* Presets & Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
              {SCRIPT_PRESETS.map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => {
                    setScriptSource(preset.code);
                    setExecutedSource(preset.code);
                  }}
                  className="px-2.5 py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700 transition-colors whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setScriptSource('');
                  setExecutedSource('');
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Clear</span>
              </button>

              {scriptOutcome.numericValue !== null && (
                <button
                  type="button"
                  onClick={() => onSendToCalculator(scriptOutcome.numericValue!)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
                >
                  <Calculator className="w-3.5 h-3.5" />
                  <span>Use Result</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleLogScript}
                disabled={Boolean(scriptOutcome.error)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 transition-colors whitespace-nowrap"
              >
                {logged ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <BookmarkPlus className="w-3.5 h-3.5" />}
                <span>{logged ? 'Logged' : 'Log'}</span>
              </button>

              <button
                type="button"
                onClick={() => setExecutedSource(scriptSource)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-lg bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                <span>Run Script</span>
              </button>
            </div>
          </div>

          {/* Code Editor */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0B0E14] overflow-hidden focus-within:border-amber-500">
            <div className="px-3.5 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
              <span>Calibra Script Editor</span>
              <span>let · fn · if/else · for i in a..b · while · print() · hex()/bin()</span>
            </div>
            <textarea
              value={scriptSource}
              onChange={(e) => setScriptSource(e.target.value)}
              rows={10}
              spellCheck={false}
              aria-label="Calibra mathematical program editor"
              placeholder={'let x = 12\nfn sq(v) = v * v\nprint("Square:", sq(x))\nsq(x)'}
              className="w-full p-3.5 bg-transparent font-mono text-base sm:text-sm leading-relaxed text-slate-900 dark:text-slate-100 focus:outline-none resize-y"
            />
          </div>

          {/* Output Console + Variable Watch */}
          {scriptOutcome.error ? (
            <div
              role="alert"
              className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 font-mono text-xs text-rose-700 dark:text-rose-300"
            >
              {scriptOutcome.error}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-2.5 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Program Output
                    </h3>
                    {scriptOutcome.finalValue !== null && (
                      <span className="font-mono tabular-nums text-xs font-semibold text-amber-700 dark:text-amber-400">
                        Return: {scriptOutcome.finalValue}
                      </span>
                    )}
                  </div>

                  {scriptOutcome.output.length > 0 ? (
                    <div className="font-mono tabular-nums text-xs text-slate-800 dark:text-slate-200 space-y-1 max-h-48 overflow-y-auto calibra-scroll">
                      {scriptOutcome.output.map((line, idx) => (
                        <div key={idx} className="py-0.5 border-b border-slate-200/50 dark:border-slate-800/60 last:border-0">
                          {line}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {scriptOutcome.finalValue !== null
                        ? 'Final expression returned cleanly. Use print(...) to emit console lines.'
                        : 'Write statements and click Run Script to inspect output.'}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-2.5">
                <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Variable Scope Watch
                </h3>
                {scriptOutcome.variables.length > 0 ? (
                  <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80 max-h-48 overflow-y-auto calibra-scroll">
                    {scriptOutcome.variables.map((v) => (
                      <div
                        key={v.name}
                        className="py-1.5 flex items-center justify-between gap-2 font-mono tabular-nums text-xs"
                      >
                        <span className="text-slate-600 dark:text-slate-400">
                          {v.name}
                        </span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {v.value}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Global variables declared with let or assignments appear here.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Step-by-Step Program Execution Trace */}
          {scriptOutcome.steps.length > 0 && (
            <StepByStepPanel
              title="Step-by-Step Program Trace"
              steps={scriptOutcome.steps}
            />
          )}
        </section>
      )}
    </div>
  );
}
