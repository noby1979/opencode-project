'use client';

import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  History,
  Calculator,
  ArrowLeftRight,
  LineChart,
  Sigma,
  Divide,
  Compass,
  Code2,
  FlaskConical,
  SquareFunction,
  BarChart3,
} from 'lucide-react';
import TopBar from './TopBar';
import ScientificCalculator from './ScientificCalculator';
import ArithmeticSolver from './ArithmeticSolver';
import AlgebraSolver, { type AlgebraSubMode } from './AlgebraSolver';
import GeometrySolver from './GeometrySolver';
import ProgrammerWorkbench from './ProgrammerWorkbench';
import AdvancedFunctionsWorkbench, {
  type AdvancedSubMode,
} from './AdvancedFunctionsWorkbench';
import CalculusWorkbench from './CalculusWorkbench';
import StatisticsWorkbench from './StatisticsWorkbench';
import UnitConverter, { type UnitConverterState } from './UnitConverter';
import FunctionGrapher, {
  PLOT_COLORS,
  type PlotFunctionItem,
} from './FunctionGrapher';
import { type QuadraticState } from './QuadraticSolver';
import HistoryLog from './HistoryLog';
import ReferenceDrawer from './ReferenceDrawer';
import VisitorCounter from './VisitorCounter';
import { formatForInput } from '@/lib/math-engine';
import type {
  AdvancedHistoryEntry,
  AlgebraHistoryEntry,
  AngleMode,
  CalculationHistoryEntry,
  ConversionHistoryEntry,
  GeometryHistoryEntry,
  HistoryEntry,
  NotationMode,
  ProgrammerHistoryEntry,
  QuadraticHistoryEntry,
  WorkspaceTab,
} from '@/lib/types';

const HISTORY_STORAGE_KEY = 'calibra.history.v1';
const THEME_STORAGE_KEY = 'calibra.theme.v1';

function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

const TAB_META: Record<WorkspaceTab, { title: string; subtitle: string }> = {
  calculator: {
    title: 'Scientific Calculator',
    subtitle:
      'Algebraic expression engine with trig, hyperbolic, log & combinatorics',
  },
  arithmetic: {
    title: 'Arithmetic Solver',
    subtitle:
      'Step-by-step PEMDAS traces, exact rational fractions, prime factorization & GCD/LCM',
  },
  algebra: {
    title: 'Algebra Solver',
    subtitle:
      'Solve linear, quadratic, nonlinear equations and 2×2 / 3×3 systems with derivations',
  },
  geometry: {
    title: 'Geometry Solver',
    subtitle:
      '2D planar shapes, 3D solids & coordinate lines with live blueprint schematics',
  },
  programmer: {
    title: 'Programming Workbench',
    subtitle:
      '64/32/16/8-bit bitwise evaluator, interactive bit register & math script runner',
  },
  advanced: {
    title: 'Advanced Functions',
    subtitle:
      'Numerical calculus, Taylor series, complex algebra, matrix operations & statistics',
  },
  calculus: {
    title: 'Calculus',
    subtitle:
      'Symbolic differentiation, integration, limits & Taylor series with step-by-step explanations',
  },
  statistics: {
    title: 'Statistics',
    subtitle:
      'Descriptive stats, quartiles, variance, regression, histograms & frequency tables',
  },
  converter: {
    title: 'Unit Converter',
    subtitle: 'Bidirectional dimensional conversion across 14 scientific scales',
  },
  grapher: {
    title: 'Function Grapher',
    subtitle:
      'Interactive Cartesian plotter with pan, zoom, root detection & coordinate probe',
  },
};

export default function Workbench() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('calculator');
  const [mobileShowHistory, setMobileShowHistory] = useState(false);
  const [referenceOpen, setReferenceOpen] = useState(false);
  const [isDark, setIsDark] = useState(false);

  // Calculator state
  const [expression, setExpression] = useState('');
  const [angleMode, setAngleMode] = useState<AngleMode>('DEG');
  const [notationMode, setNotationMode] = useState<NotationMode>('DEC');
  const [ansValue, setAnsValue] = useState<number>(0);

  // Algebra state
  const [algebraSubMode, setAlgebraSubMode] =
    useState<AlgebraSubMode>('equation');
  const [algebraEquation, setAlgebraEquation] = useState('2(x - 3) + 4 = 5x - 10');

  // Unit converter state
  const [converterState, setConverterState] = useState<UnitConverterState>({
    categoryId: 'length',
    fromUnitId: 'km',
    toUnitId: 'mi',
    inputValue: '10',
  });

  // Grapher state
  const [plotFunctions, setPlotFunctions] = useState<PlotFunctionItem[]>([
    {
      id: 'f-1',
      expression: 'x^2 - 2x - 3',
      color: PLOT_COLORS[0],
      visible: true,
    },
    {
      id: 'f-2',
      expression: 'x - 1',
      color: PLOT_COLORS[1],
      visible: true,
    },
  ]);

  // Quadratic solver state
  const [quadraticState, setQuadraticState] = useState<QuadraticState>({
    a: '1',
    b: '-5',
    c: '6',
  });

  // Persistent History Log
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
        if (savedHistory) {
          const parsed = JSON.parse(savedHistory);
          if (Array.isArray(parsed)) {
            setHistory(parsed);
            const lastCalc = parsed.find(
              (e): e is CalculationHistoryEntry => e.kind === 'calculation'
            );
            if (lastCalc && Number.isFinite(lastCalc.rawValue)) {
              setAnsValue(lastCalc.rawValue);
            }
          }
        }

        const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
        const prefersDark =
          typeof window !== 'undefined' &&
          window.matchMedia('(prefers-color-scheme: dark)').matches;
        const shouldDark =
          savedTheme === 'dark' || (savedTheme === null && prefersDark);
        setIsDark(shouldDark);
        document.documentElement.classList.toggle('dark', shouldDark);
      } catch {
        // ignore storage errors
      } finally {
        setHydrated(true);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore quota errors
    }
  }, [history, hydrated]);

  const handleToggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      document.documentElement.classList.toggle('dark', next);
      try {
        localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleEvaluateSuccess = (payload: {
    expression: string;
    value: number;
    formatted: string;
    angleMode?: AngleMode;
    notationMode?: NotationMode;
  }) => {
    setAnsValue(payload.value);
    const entry: CalculationHistoryEntry = {
      id: createId(),
      kind: 'calculation',
      expression: payload.expression,
      result: payload.formatted,
      rawValue: payload.value,
      angleMode: payload.angleMode ?? angleMode,
      notationMode: payload.notationMode ?? notationMode,
      timestamp: Date.now(),
      pinned: false,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 200));
  };

  const handleLogConversion = (payload: {
    categoryId: string;
    categoryLabel: string;
    fromValue: string;
    fromUnitId: string;
    fromSymbol: string;
    toValue: string;
    toUnitId: string;
    toSymbol: string;
  }) => {
    const entry: ConversionHistoryEntry = {
      id: createId(),
      kind: 'conversion',
      ...payload,
      timestamp: Date.now(),
      pinned: false,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 200));
  };

  const handleLogQuadratic = (payload: {
    a: number;
    b: number;
    c: number;
    equationDisplay: string;
    rootsSummary: string;
    natureLabel: string;
  }) => {
    const entry: QuadraticHistoryEntry = {
      id: createId(),
      kind: 'quadratic',
      ...payload,
      timestamp: Date.now(),
      pinned: false,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 200));
  };

  const handleLogAlgebra = (payload: {
    subMode: 'equation' | 'system';
    equationDisplay: string;
    solutionSummary: string;
    classification: string;
    rawInput: string;
  }) => {
    const entry: AlgebraHistoryEntry = {
      id: createId(),
      kind: 'algebra',
      ...payload,
      timestamp: Date.now(),
      pinned: false,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 200));
  };

  const handleLogGeometry = (payload: {
    shapeId: string;
    shapeLabel: string;
    inputsSummary: string;
    primaryResult: string;
    primaryValue: number;
  }) => {
    const entry: GeometryHistoryEntry = {
      id: createId(),
      kind: 'geometry',
      ...payload,
      timestamp: Date.now(),
      pinned: false,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 200));
  };

  const handleLogProgrammer = (payload: {
    subMode: 'bitwise' | 'script';
    expressionDisplay: string;
    resultSummary: string;
    numericValue?: number;
  }) => {
    const entry: ProgrammerHistoryEntry = {
      id: createId(),
      kind: 'programmer',
      ...payload,
      timestamp: Date.now(),
      pinned: false,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 200));
  };

  const handleLogAdvanced = (payload: {
    subMode: AdvancedSubMode;
    expressionDisplay: string;
    resultSummary: string;
    numericValue?: number;
  }) => {
    const entry: AdvancedHistoryEntry = {
      id: createId(),
      kind: 'advanced',
      ...payload,
      timestamp: Date.now(),
      pinned: false,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 200));
  };

  const handleSendToConverter = (value: number) => {
    setConverterState((prev) => ({
      ...prev,
      inputValue: formatForInput(value),
    }));
    setActiveTab('converter');
    setMobileShowHistory(false);
  };

  const handleSendToCalculator = (value: number) => {
    setExpression(formatForInput(value));
    setActiveTab('calculator');
    setMobileShowHistory(false);
  };

  const handleOpenInGrapher = (expr: string) => {
    setPlotFunctions((prev) => {
      const rest = prev.slice(1);
      return [
        {
          id: prev[0]?.id ?? 'f-1',
          expression: expr,
          color: PLOT_COLORS[0],
          visible: true,
        },
        ...rest,
      ];
    });
    setActiveTab('grapher');
    setMobileShowHistory(false);
  };

  const handleOpenMultipleInGrapher = (expressions: string[]) => {
    setPlotFunctions(
      expressions.slice(0, 4).map((expr, idx) => ({
        id: `f-${idx + 1}`,
        expression: expr,
        color: PLOT_COLORS[idx % PLOT_COLORS.length],
        visible: true,
      }))
    );
    setActiveTab('grapher');
    setMobileShowHistory(false);
  };

  const handleLoadCalculation = (entry: CalculationHistoryEntry) => {
    setExpression(entry.expression);
    setAngleMode(entry.angleMode);
    setNotationMode(entry.notationMode);
    setActiveTab('calculator');
    setMobileShowHistory(false);
  };

  const handleInsertValue = (valueText: string) => {
    setActiveTab('calculator');
    setMobileShowHistory(false);
    setExpression((prev) => prev + valueText);
  };

  const handleLoadConversion = (entry: ConversionHistoryEntry) => {
    setConverterState({
      categoryId: entry.categoryId,
      fromUnitId: entry.fromUnitId,
      toUnitId: entry.toUnitId,
      inputValue: entry.fromValue,
    });
    setActiveTab('converter');
    setMobileShowHistory(false);
  };

  const handleLoadQuadratic = (entry: QuadraticHistoryEntry) => {
    setQuadraticState({
      a: formatForInput(entry.a),
      b: formatForInput(entry.b),
      c: formatForInput(entry.c),
    });
    setAlgebraSubMode('quadratic');
    setActiveTab('algebra');
    setMobileShowHistory(false);
  };

  const handleLoadAlgebra = (entry: AlgebraHistoryEntry) => {
    setAlgebraSubMode(entry.subMode);
    if (entry.subMode === 'equation') {
      setAlgebraEquation(entry.rawInput);
    }
    setActiveTab('algebra');
    setMobileShowHistory(false);
  };

  const handleLoadGeometry = () => {
    setActiveTab('geometry');
    setMobileShowHistory(false);
  };

  const handleLoadProgrammer = () => {
    setActiveTab('programmer');
    setMobileShowHistory(false);
  };

  const handleLoadAdvanced = () => {
    setActiveTab('advanced');
    setMobileShowHistory(false);
  };

  const handleTogglePin = (id: string) => {
    setHistory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, pinned: !item.pinned } : item
      )
    );
  };

  const handleUpdateNote = (id: string, note: string) => {
    setHistory((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, note: note || undefined } : item
      )
    );
  };

  const handleDeleteEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearAll = () => {
    setHistory((prev) => prev.filter((item) => item.pinned));
  };

  const handleInsertConstant = (token: string) => {
    setActiveTab('calculator');
    setMobileShowHistory(false);
    setExpression((prev) => prev + token);
  };

  const meta = TAB_META[activeTab];

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          setMobileShowHistory(false);
        }}
        onOpenReference={() => setReferenceOpen(true)}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
      />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {/* Workspace Toolbar (Mode Switch + Visitor Counter + Mobile History Toggle) */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-3 min-w-0">
            <h1 className="text-lg sm:text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {meta.title}
            </h1>
            <span className="text-slate-300 dark:text-slate-700 select-none">
              ·
            </span>
            <VisitorCounter />
            <span className="hidden xl:inline text-xs text-slate-500 dark:text-slate-400 truncate">
              {meta.subtitle}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Compact Workspace Mode Switcher */}
            <div
              role="group"
              aria-label="Workspace mode"
              className="inline-flex items-center p-0.5 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-x-auto max-w-full"
            >
              {(
                [
                  { id: 'calculator', label: 'Scientific', Icon: Calculator },
                  { id: 'arithmetic', label: 'Arithmetic', Icon: Divide },
                  { id: 'algebra', label: 'Algebra', Icon: Sigma },
                  { id: 'geometry', label: 'Geometry', Icon: Compass },
                  { id: 'programmer', label: 'Programming', Icon: Code2 },
                  { id: 'advanced', label: 'Advanced', Icon: FlaskConical },
                  { id: 'calculus', label: 'Calculus', Icon: SquareFunction },
                  { id: 'statistics', label: 'Statistics', Icon: BarChart3 },
                  { id: 'converter', label: 'Converter', Icon: ArrowLeftRight },
                  { id: 'grapher', label: 'Grapher', Icon: LineChart },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setActiveTab(id);
                    setMobileShowHistory(false);
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    activeTab === id && !mobileShowHistory
                      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>

            {/* Mobile-only History Tape toggle */}
            <button
              type="button"
              onClick={() => setMobileShowHistory((v) => !v)}
              className={`lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                mobileShowHistory
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Tape ({history.length})</span>
            </button>
          </div>
        </div>

        {/* Asymmetric Split Console: Main Instrument Stage + Persistent History Tape */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_390px] xl:grid-cols-[minmax(0,1fr)_420px] gap-5 items-start">
          {/* Main Instrument Stage */}
          <div className={mobileShowHistory ? 'hidden lg:block' : 'block'}>
            <AnimatePresence mode="wait" initial={false}>
              {activeTab === 'calculator' && (
                <motion.div
                  key="calculator"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ScientificCalculator
                    expression={expression}
                    onChangeExpression={setExpression}
                    angleMode={angleMode}
                    onChangeAngleMode={setAngleMode}
                    notationMode={notationMode}
                    onChangeNotationMode={setNotationMode}
                    ansValue={ansValue}
                    onEvaluateSuccess={handleEvaluateSuccess}
                    onSendToConverter={handleSendToConverter}
                  />
                </motion.div>
              )}

              {activeTab === 'arithmetic' && (
                <motion.div
                  key="arithmetic"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ArithmeticSolver
                    onLogCalculation={handleEvaluateSuccess}
                    onSendToCalculator={handleSendToCalculator}
                  />
                </motion.div>
              )}

              {activeTab === 'algebra' && (
                <motion.div
                  key="algebra"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <AlgebraSolver
                    subMode={algebraSubMode}
                    onChangeSubMode={setAlgebraSubMode}
                    equationInput={algebraEquation}
                    onChangeEquationInput={setAlgebraEquation}
                    angleMode={angleMode}
                    onChangeAngleMode={setAngleMode}
                    quadraticState={quadraticState}
                    onChangeQuadraticState={setQuadraticState}
                    onLogQuadratic={handleLogQuadratic}
                    onLogAlgebra={handleLogAlgebra}
                    onOpenInGrapher={handleOpenInGrapher}
                    onOpenMultipleInGrapher={handleOpenMultipleInGrapher}
                    onSendToCalculator={handleSendToCalculator}
                  />
                </motion.div>
              )}

              {activeTab === 'geometry' && (
                <motion.div
                  key="geometry"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <GeometrySolver
                    onLogGeometry={handleLogGeometry}
                    onSendToCalculator={handleSendToCalculator}
                  />
                </motion.div>
              )}

              {activeTab === 'programmer' && (
                <motion.div
                  key="programmer"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <ProgrammerWorkbench
                    onLogProgrammer={handleLogProgrammer}
                    onSendToCalculator={handleSendToCalculator}
                  />
                </motion.div>
              )}

              {activeTab === 'advanced' && (
                <motion.div
                  key="advanced"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <AdvancedFunctionsWorkbench
                    angleMode={angleMode}
                    onChangeAngleMode={setAngleMode}
                    onLogAdvanced={handleLogAdvanced}
                    onSendToCalculator={handleSendToCalculator}
                    onOpenMultipleInGrapher={handleOpenMultipleInGrapher}
                  />
                </motion.div>
              )}

              {activeTab === 'calculus' && (
                <motion.div
                  key="calculus"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <CalculusWorkbench
                    angleMode={angleMode}
                    onChangeAngleMode={setAngleMode}
                  />
                </motion.div>
              )}

              {activeTab === 'statistics' && (
                <motion.div
                  key="statistics"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <StatisticsWorkbench />
                </motion.div>
              )}

              {activeTab === 'converter' && (
                <motion.div
                  key="converter"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <UnitConverter
                    state={converterState}
                    onChangeState={setConverterState}
                    onLogConversion={handleLogConversion}
                    onSendToCalculator={handleSendToCalculator}
                  />
                </motion.div>
              )}

              {activeTab === 'grapher' && (
                <motion.div
                  key="grapher"
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.14, ease: [0.16, 1, 0.3, 1] }}
                >
                  <FunctionGrapher
                    functions={plotFunctions}
                    onChangeFunctions={setPlotFunctions}
                    angleMode={angleMode}
                    onChangeAngleMode={setAngleMode}
                    ansValue={ansValue}
                    onLogPointEvaluation={handleEvaluateSuccess}
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Persistent History Log Tape */}
          <div className={mobileShowHistory ? 'block' : 'hidden lg:block'}>
            <HistoryLog
              entries={history}
              onLoadCalculation={handleLoadCalculation}
              onInsertValue={handleInsertValue}
              onLoadConversion={handleLoadConversion}
              onLoadQuadratic={handleLoadQuadratic}
              onLoadAlgebra={handleLoadAlgebra}
              onLoadGeometry={handleLoadGeometry}
              onLoadProgrammer={handleLoadProgrammer}
              onLoadAdvanced={handleLoadAdvanced}
              onTogglePin={handleTogglePin}
              onUpdateNote={handleUpdateNote}
              onDeleteEntry={handleDeleteEntry}
              onClearAll={handleClearAll}
            />
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-white/60 dark:bg-slate-900/60">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 h-10 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Calibra Scientific Workbench</span>
          <VisitorCounter />
        </div>
      </footer>

      <ReferenceDrawer
        open={referenceOpen}
        onClose={() => setReferenceOpen(false)}
        onInsertConstant={handleInsertConstant}
      />
    </div>
  );
}
