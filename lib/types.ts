export type AngleMode = 'DEG' | 'RAD' | 'GRAD';
export type NotationMode = 'DEC' | 'SCI' | 'ENG';
export type WorkspaceTab =
  | 'calculator'
  | 'arithmetic'
  | 'algebra'
  | 'geometry'
  | 'programmer'
  | 'advanced'
  | 'calculus'
  | 'statistics'
  | 'converter'
  | 'grapher';

export interface CalculationHistoryEntry {
  id: string;
  kind: 'calculation';
  expression: string;
  result: string;
  rawValue: number;
  angleMode: AngleMode;
  notationMode: NotationMode;
  timestamp: number;
  pinned: boolean;
  note?: string;
}

export interface ConversionHistoryEntry {
  id: string;
  kind: 'conversion';
  categoryId: string;
  categoryLabel: string;
  fromValue: string;
  fromUnitId: string;
  fromSymbol: string;
  toValue: string;
  toUnitId: string;
  toSymbol: string;
  timestamp: number;
  pinned: boolean;
  note?: string;
}

export interface QuadraticHistoryEntry {
  id: string;
  kind: 'quadratic';
  a: number;
  b: number;
  c: number;
  equationDisplay: string;
  rootsSummary: string;
  natureLabel: string;
  timestamp: number;
  pinned: boolean;
  note?: string;
}

export interface AlgebraHistoryEntry {
  id: string;
  kind: 'algebra';
  subMode: 'equation' | 'system';
  equationDisplay: string;
  solutionSummary: string;
  classification: string;
  rawInput: string;
  timestamp: number;
  pinned: boolean;
  note?: string;
}

export interface GeometryHistoryEntry {
  id: string;
  kind: 'geometry';
  shapeId: string;
  shapeLabel: string;
  inputsSummary: string;
  primaryResult: string;
  primaryValue: number;
  timestamp: number;
  pinned: boolean;
  note?: string;
}

export interface ProgrammerHistoryEntry {
  id: string;
  kind: 'programmer';
  subMode: 'bitwise' | 'script';
  expressionDisplay: string;
  resultSummary: string;
  numericValue?: number;
  timestamp: number;
  pinned: boolean;
  note?: string;
}

export interface AdvancedHistoryEntry {
  id: string;
  kind: 'advanced';
  subMode: 'calculus' | 'complex' | 'matrix' | 'statistics';
  expressionDisplay: string;
  resultSummary: string;
  numericValue?: number;
  timestamp: number;
  pinned: boolean;
  note?: string;
}

export type HistoryEntry =
  | CalculationHistoryEntry
  | ConversionHistoryEntry
  | QuadraticHistoryEntry
  | AlgebraHistoryEntry
  | GeometryHistoryEntry
  | ProgrammerHistoryEntry
  | AdvancedHistoryEntry;

export interface PhysicalConstant {
  symbol: string;
  token: string;
  name: string;
  value: number;
  unit: string;
  category: 'Mathematical' | 'Physics' | 'Chemistry';
}
