// ============================================================================
// SYMBOLIC CALCULUS ENGINE
//
// Exact symbolic algebra on an internal AST + symbolic differentiation +
// symbolic integration, with numerical fallbacks. Complements the numerical
// Calculus Lab in lib/advanced-math.ts.
//
// Supported symbolic functions: sin cos tan sec csc cot, asin acos atan,
// sinh cosh tanh, asinh acosh atanh, ln log exp sqrt cbrt abs (and π / e).
// Power rule handles arbitrary exponents, product/quotient/chain rules are
// applied automatically, and constants fold throughout.
// ============================================================================

export type SymNode =
  | { k: 'num'; v: number }
  | { k: 'sym'; name: string } // symbols: 'pi', 'e', or variable
  | { k: 'neg'; arg: SymNode }
  | { k: 'bin'; op: '+' | '-' | '*' | '/' | '^'; l: SymNode; r: SymNode }
  | { k: 'call'; fn: string; arg: SymNode };

export interface SymStep {
  title: string;
  detail: string;
  expressionState?: string;
}

export type SymParseResult =
  | { ok: true; node: SymNode }
  | { ok: false; error: string };

// ----------------------------------------------------------------------------
// Constants & predicates
// ----------------------------------------------------------------------------

const NUM0: SymNode = { k: 'num', v: 0 };
const NUM1: SymNode = { k: 'num', v: 1 };

const PI: SymNode = { k: 'sym', name: 'pi' };
const E_CONST: SymNode = { k: 'sym', name: 'e' };

const CONST_NAMES = new Set(['pi', 'PI', 'π', 'e', 'E']);

function isNum(n: SymNode, v?: number): boolean {
  return n.k === 'num' && (v === undefined || n.v === v);
}

function isConstantSymbol(n: SymNode): boolean {
  return n.k === 'sym' && (n.name === 'pi' || n.name === 'e');
}

function roundSig(v: number, sig = 12): number {
  if (!Number.isFinite(v)) return v;
  if (v === 0) return 0;
  const mag = Math.pow(10, sig - 1 - Math.floor(Math.log10(Math.abs(v))));
  return Math.round(v * mag) / mag;
}

function numToStr(v: number): string {
  if (!Number.isFinite(v)) return 'Undefined';
  if (Number.isInteger(v) && Math.abs(v) < 1e15) return String(v);
  const rounded = roundSig(v);
  if (Number.isInteger(rounded) && Math.abs(rounded) < 1e15) return String(rounded);
  return String(rounded);
}

// ----------------------------------------------------------------------------
// Parser (recursive descent; implicit multiplication; unicode normalization)
// ----------------------------------------------------------------------------

const SUPERSCRIPT_MAP: Record<string, string> = {
  '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4',
  '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9', '⁻': '-',
};

function normalizeInput(raw: string): string {
  let s = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−|–|—/g, '-')
    .replace(/√\(/g, 'sqrt(')
    .replace(/π/g, 'pi')
    .replace(/\bPI\b/g, 'pi')
    .trim();
  // Unicode superscript exponents: x² -> x^2, x⁻³ -> x^-3, (x+1)² -> (x+1)^2
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => {
    const digits = Array.from(m).map((c) => SUPERSCRIPT_MAP[c] ?? c).join('');
    return `^${digits}`;
  });
  // Bare √ prefix: √x -> sqrt(x)  (√( ... ) already handled above)
  s = s.replace(/√([a-zA-Z0-9.]+)/g, 'sqrt($1)');
  return s;
}

const FUNC_ALIASES: Record<string, string> = {
  ln: 'ln',
  log: 'log', // base-10 log in the app's main engine
  log10: 'log',
  log2: 'log2',
  exp: 'exp',
  sqrt: 'sqrt',
  cbrt: 'cbrt',
  sin: 'sin',
  cos: 'cos',
  tan: 'tan',
  sec: 'sec',
  csc: 'csc',
  cosec: 'csc',
  cot: 'cot',
  asin: 'asin',
  arcsin: 'asin',
  acos: 'acos',
  arccos: 'acos',
  atan: 'atan',
  arctan: 'atan',
  sinh: 'sinh',
  cosh: 'cosh',
  tanh: 'tanh',
  asinh: 'asinh',
  arcsinh: 'asinh',
  acosh: 'acosh',
  arccosh: 'acosh',
  atanh: 'atanh',
  arctanh: 'atanh',
  abs: 'abs',
};

class SymParser {
  private pos = 0;
  private input: string;
  private variable: string;
  constructor(input: string, variable: string) {
    this.input = input;
    this.variable = variable;
  }

  parse(): SymNode {
    const node = this.parseAddSub();
    if (this.pos < this.input.length) {
      throw new Error(`Unexpected token "${this.input.slice(this.pos, this.pos + 8)}"`);
    }
    return node;
  }

  private peek(): string {
    return this.input[this.pos] ?? '';
  }

  private skipWs(): void {
    while (/\s/.test(this.peek())) this.pos++;
  }

  private parseAddSub(): SymNode {
    let left = this.parseMulDiv();
    while (true) {
      this.skipWs();
      const ch = this.peek();
      if (ch === '+' || ch === '-') {
        this.pos++;
        const right = this.parseMulDiv();
        left = { k: 'bin', op: ch, l: left, r: right };
      } else break;
    }
    return left;
  }

  private parseMulDiv(): SymNode {
    let left = this.parseUnary();
    while (true) {
      this.skipWs();
      const ch = this.peek();
      if (ch === '*' || ch === '/') {
        this.pos++;
        const right = this.parseUnary();
        left = { k: 'bin', op: ch, l: left, r: right };
      } else if (this.startsValue()) {
        // implicit multiplication: 2x, 2(x+1), (x+1)(x-1), 2sin(x), x pi
        const right = this.parseUnary();
        left = { k: 'bin', op: '*', l: left, r: right };
      } else break;
    }
    return left;
  }

  /** True when the upcoming token begins a value (implicit multiplication). */
  private startsValue(): boolean {
    const ch = this.peek();
    if (ch === '' || ch === ')' || ch === ',') return false;
    if (/[0-9.]/.test(ch)) return true;
    if (ch === '(') return true;
    if (/[a-zA-Z_]/.test(ch)) return true;
    return false;
  }

  private parseUnary(): SymNode {
    this.skipWs();
    const ch = this.peek();
    if (ch === '-') {
      this.pos++;
      return { k: 'neg', arg: this.parseUnary() };
    }
    if (ch === '+') {
      this.pos++;
      return this.parseUnary();
    }
    return this.parsePower();
  }

  private parsePower(): SymNode {
    const base = this.parseAtom();
    this.skipWs();
    if (this.peek() === '^') {
      this.pos++;
      // right-associative; exponent may carry unary minus
      const exp = this.parseUnary();
      return { k: 'bin', op: '^', l: base, r: exp };
    }
    return base;
  }

  private parseAtom(): SymNode {
    this.skipWs();
    const ch = this.peek();
    if (ch === '') throw new Error('Unexpected end of expression');
    if (ch === '(') {
      this.pos++;
      const inner = this.parseAddSub();
      this.skipWs();
      if (this.peek() !== ')') throw new Error('Missing closing parenthesis');
      this.pos++;
      return inner;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let hasDot = false;
      while (/[0-9.]/.test(this.peek())) {
        if (this.peek() === '.') {
          if (hasDot) throw new Error('Invalid decimal number');
          hasDot = true;
        }
        numStr += this.peek();
        this.pos++;
      }
      // scientific notation 1.5e-4
      if (
        (this.peek() === 'e' || this.peek() === 'E') &&
        /[0-9+-]/.test(this.input[this.pos + 1] ?? '') &&
        (this.input[this.pos + 1] === '+' || this.input[this.pos + 1] === '-' || /[0-9]/.test(this.input[this.pos + 1] ?? ''))
      ) {
        const save = this.pos;
        this.pos++;
        let expStr = '';
        if (this.peek() === '+' || this.peek() === '-') {
          expStr += this.peek();
          this.pos++;
        }
        let digits = '';
        while (/[0-9]/.test(this.peek())) {
          digits += this.peek();
          this.pos++;
        }
        if (digits) numStr += `e${expStr}${digits}`;
        else this.pos = save;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) throw new Error(`Invalid number "${numStr}"`);
      return { k: 'num', v: val };
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (/[a-zA-Z0-9_]/.test(this.peek())) {
        id += this.peek();
        this.pos++;
      }
      // scientific-notation guard happens inside numbers; bare 'e' is Euler's number
      if (CONST_NAMES.has(id)) {
        if (id === 'pi' || id === 'PI' || id === 'π') return PI;
        return E_CONST;
      }
      const fn = FUNC_ALIASES[id.toLowerCase()];
      if (fn) {
        this.skipWs();
        if (this.peek() === '(') {
          this.pos++;
          const arg = this.parseAddSub();
          this.skipWs();
          // tolerate multi-arg built-ins by consuming & ignoring extra args? -> reject for clarity
          if (this.peek() === ',') {
            throw new Error(`${id}() takes exactly one argument`);
          }
          if (this.peek() !== ')') throw new Error(`Missing ")" for ${id}`);
          this.pos++;
          return { k: 'call', fn, arg };
        }
        // shorthand: sin x -> sin(x)
        const arg = this.parseUnary();
        return { k: 'call', fn, arg };
      }
      if (id.toLowerCase() === this.variable.toLowerCase()) {
        return { k: 'sym', name: this.variable };
      }
      // Unknown identifiers become symbols (constants like a, b...); treat as independent of variable.
      return { k: 'sym', name: id };
    }
    throw new Error(`Unexpected character "${ch}"`);
  }
}

export function parseSymbolic(
  raw: string,
  variable = 'x',
  angleMode: 'DEG' | 'RAD' | 'GRAD' = 'RAD'
): SymParseResult {
  const input = normalizeInput(raw);
  if (!input) return { ok: false, error: 'Empty expression' };
  try {
    let node = new SymParser(input, variable).parse();
    if (angleMode !== 'RAD') {
      // Calculus (differentiation/integration) is done in radians. Convert
      // trig arguments from DEG/GRAD to radians so results match the app's
      // numerical engine, which applies angleMode when evaluating.
      node = convertTrigAngleMode(node, angleMode);
    }
    return { ok: true, node };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}

const TRIG_FUNCS = new Set(['sin', 'cos', 'tan', 'sec', 'csc', 'cot']);
const INVERSE_TRIG = new Set(['asin', 'acos', 'atan']);

function angleFactor(mode: 'DEG' | 'RAD' | 'GRAD'): number {
  return mode === 'DEG' ? Math.PI / 180 : mode === 'GRAD' ? Math.PI / 200 : 1;
}

/**
 * Rewrite trig calls so everything inside operates in radians:
 *   sin(x) in DEG mode  ->  sin((pi/180) * x)
 *   asin(x) in DEG mode ->  (180/pi) * asin(x)   (result converted back)
 */
function convertTrigAngleMode(n: SymNode, mode: 'DEG' | 'RAD' | 'GRAD'): SymNode {
  if (mode === 'RAD') return n;
  const k = angleFactor(mode);
  const kInv = 1 / k;
  const kNum: SymNode = { k: 'num', v: k };
const kInvNum: SymNode = { k: 'num', v: kInv };
const walk = (node: SymNode): SymNode => {
    switch (node.k) {
      case 'num':
      case 'sym':
        return node;
      case 'neg':
        return { k: 'neg', arg: walk(node.arg) };
      case 'bin':
        return { k: 'bin', op: node.op, l: walk(node.l), r: walk(node.r) };
      case 'call': {
        const arg = walk(node.arg);
        if (TRIG_FUNCS.has(node.fn)) {
          return { k: 'call', fn: node.fn, arg: smul(arg, kNum) };
        }
        if (INVERSE_TRIG.has(node.fn)) {
          return smul({ k: 'call', fn: node.fn, arg }, kInvNum);
        }
        return { k: 'call', fn: node.fn, arg };
      }
    }
  };
  return walk(n);
}

// ----------------------------------------------------------------------------
// Smart constructors (light simplification during construction)
// ----------------------------------------------------------------------------

function sneg(a: SymNode): SymNode {
  if (a.k === 'num') return { k: 'num', v: -a.v };
  if (a.k === 'neg') return a.arg;
  if (a.k === 'bin' && a.op === '+') return { k: 'bin', op: '-', l: sneg(a.l), r: a.r };
  return { k: 'neg', arg: a };
}

function sadd(a: SymNode, b: SymNode): SymNode {
  if (isNum(a, 0)) return b;
  if (isNum(b, 0)) return a;
  if (a.k === 'num' && b.k === 'num') return { k: 'num', v: roundSig(a.v + b.v) };
  if (a.k === 'neg') return ssub(b, a.arg);
  if (b.k === 'neg') return ssub(a, b.arg);
  return { k: 'bin', op: '+', l: a, r: b };
}

function ssub(a: SymNode, b: SymNode): SymNode {
  if (isNum(b, 0)) return a;
  if (isNum(a, 0)) return sneg(b);
  if (a.k === 'num' && b.k === 'num') return { k: 'num', v: roundSig(a.v - b.v) };
  if (b.k === 'neg') return sadd(a, b.arg);
  if (symEq(a, b)) return NUM0;
  return { k: 'bin', op: '-', l: a, r: b };
}

function smul(a: SymNode, b: SymNode): SymNode {
  if (isNum(a, 0) || isNum(b, 0)) return NUM0;
  if (isNum(a, 1)) return b;
  if (isNum(b, 1)) return a;
  if (isNum(a, -1)) return sneg(b);
  if (isNum(b, -1)) return sneg(a);
  if (a.k === 'num' && b.k === 'num') return { k: 'num', v: roundSig(a.v * b.v) };
  // constant folding: 2 * (3 * x) -> 6 * x ; (2 * a) * (3 * b) -> 6 * a * b
  if (a.k === 'num' && b.k === 'bin' && b.op === '*' && b.l.k === 'num') {
    return smul({ k: 'num', v: roundSig(a.v * b.l.v) }, b.r);
  }
  if (b.k === 'num' && a.k === 'bin' && a.op === '*' && a.l.k === 'num') {
    return smul({ k: 'num', v: roundSig(b.v * a.l.v) }, a.r);
  }
  if (a.k === 'neg' && b.k === 'neg') return smul(a.arg, b.arg);
  if (a.k === 'neg') return sneg(smul(a.arg, b));
  if (b.k === 'neg') return sneg(smul(a, b.arg));
  return { k: 'bin', op: '*', l: a, r: b };
}

function sdiv(a: SymNode, b: SymNode): SymNode {
  if (isNum(a, 0)) return NUM0;
  if (isNum(b, 1)) return a;
  if (isNum(b, -1)) return sneg(a);
  if (a.k === 'num' && b.k === 'num' && b.v !== 0) return { k: 'num', v: roundSig(a.v / b.v) };
  if (b.k === 'num' && b.v !== 0) {
    // a / c -> (1/c) * a  (keeps fractions visible when c doesn't divide)
    if (a.k === 'num') return { k: 'num', v: roundSig(a.v / b.v) };
    return smul({ k: 'num', v: roundSig(1 / b.v) }, a);
  }
  if (symEq(a, b)) return NUM1;
  if (b.k === 'neg') return sneg(sdiv(a, b.arg));
  if (a.k === 'neg') return sneg(sdiv(a.arg, b));
  // Cancel common multiplicative factors between numerator and denominator:
  // (a*c)/(b*c) -> a/b ; (c*a)/c -> a ; (a*c)/c -> a
  const cancelled = cancelCommonFactors(a, b);
  if (cancelled !== null) return cancelled;
  return { k: 'bin', op: '/', l: a, r: b };
}

/**
 * Split a rational expression into numerator factors and denominator factors.
 * Handles nested products and fractions: (a/b)*c -> num a,c den b;
 * (a/b)/c -> num a den b,c ; a/(b*c) -> num a den b,c. Pulls -1 out of `neg`.
 */
function splitRatio(n: SymNode, num: SymNode[], den: SymNode[]): void {
  if (n.k === 'bin' && n.op === '/') {
    splitRatio(n.l, num, den);
    splitRatio(n.r, den, num); // dividing by a fraction flips it
    return;
  }
  if (n.k === 'bin' && n.op === '*') {
    splitRatio(n.l, num, den);
    splitRatio(n.r, num, den);
    return;
  }
  if (n.k === 'neg') {
    num.push(NUM_MINUS1);
    splitRatio(n.arg, num, den);
    return;
  }
  num.push(n);
}

const NUM_MINUS1: SymNode = { k: 'num', v: -1 };

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x || 1;
}

/** Rebuild a product from factors with numeric coefficient folded in front. */
function rebuildProduct(factors: SymNode[], numericCoef: number): SymNode {
  let out: SymNode = { k: 'num', v: roundSig(numericCoef) };
  for (const f of factors) out = smul(out, f);
  return out;
}

/**
 * Cancel factors shared by numerator and denominator.
 * Returns null when nothing changed.
 */
function cancelCommonFactors(a: SymNode, b: SymNode): SymNode | null {
  const numFactors: SymNode[] = [];
  const denFactors: SymNode[] = [];
  splitRatio(a, numFactors, denFactors);
  splitRatio(b, denFactors, numFactors); // dividing by b flips its factors

  let numCoef = 1;
  let denCoef = 1;
  const numRest: SymNode[] = [];
  const denRest: SymNode[] = [];
  for (const f of numFactors) {
    if (f.k === 'num') numCoef *= f.v;
    else numRest.push(f);
  }
  for (const f of denFactors) {
    if (f.k === 'num') denCoef *= f.v;
    else denRest.push(f);
  }

  const numOut = [...numRest];
  const denOut = [...denRest];
  let cancelledAny = false;
  for (let i = numOut.length - 1; i >= 0; i--) {
    const j = denOut.findIndex((d) => symEq(d, numOut[i]));
    if (j >= 0) {
      numOut.splice(i, 1);
      denOut.splice(j, 1);
      cancelledAny = true;
    }
  }

  // reduce numeric coefficients by gcd (keep sign on numerator)
  let coefChanged = false;
  if (numCoef !== 0 && denCoef !== 0 && Number.isInteger(numCoef) && Number.isInteger(denCoef)) {
    const g = gcdInt(numCoef, denCoef);
    if (g > 1) {
      numCoef /= g;
      denCoef /= g;
      coefChanged = true;
    }
  }
  if (denCoef < 0) {
    numCoef = -numCoef;
    denCoef = -denCoef;
    coefChanged = true;
  }

  if (!cancelledAny && !coefChanged) return null;

  const numerator = rebuildProduct(numOut, numCoef);
  if (denOut.length === 0 && denCoef === 1) return numerator;
  const denominator = rebuildProduct(denOut, denCoef);
  if (isNum(denominator, 1)) return numerator;
  if (isNum(numerator, 0)) return NUM0;
  return { k: 'bin', op: '/', l: numerator, r: denominator };
}

function spow(a: SymNode, b: SymNode): SymNode {
  if (isNum(b, 0)) return NUM1;
  if (isNum(b, 1)) return a;
  if (isNum(a, 0)) return NUM0;
  if (isNum(a, 1)) return NUM1;
  if (a.k === 'num' && b.k === 'num') {
    const v = Math.pow(a.v, b.v);
    if (Number.isFinite(v)) return { k: 'num', v: roundSig(v) };
  }
  return { k: 'bin', op: '^', l: a, r: b };
}

// ----------------------------------------------------------------------------
// Structural equality + substitution
// ----------------------------------------------------------------------------

export function symEq(a: SymNode, b: SymNode): boolean {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case 'num':
      return Math.abs(a.v - (b as { k: 'num'; v: number }).v) < 1e-12;
    case 'sym':
      return a.name === (b as { k: 'sym'; name: string }).name;
    case 'neg':
      return symEq(a.arg, (b as { k: 'neg'; arg: SymNode }).arg);
    case 'bin': {
      const bb = b as { k: 'bin'; op: string; l: SymNode; r: SymNode };
      return a.op === bb.op && symEq(a.l, bb.l) && symEq(a.r, bb.r);
    }
    case 'call': {
      const bb = b as { k: 'call'; fn: string; arg: SymNode };
      return a.fn === bb.fn && symEq(a.arg, bb.arg);
    }
  }
}

export function substitute(node: SymNode, variable: string, replacement: SymNode): SymNode {
  switch (node.k) {
    case 'num':
      return node;
    case 'sym':
      return node.name === variable ? replacement : node;
    case 'neg':
      return { k: 'neg', arg: substitute(node.arg, variable, replacement) };
    case 'bin':
      return {
        k: 'bin',
        op: node.op,
        l: substitute(node.l, variable, replacement),
        r: substitute(node.r, variable, replacement),
      };
    case 'call':
      return { k: 'call', fn: node.fn, arg: substitute(node.arg, variable, replacement) };
  }
}

export function containsVariable(node: SymNode, variable: string): boolean {
  switch (node.k) {
    case 'num':
      return false;
    case 'sym':
      return node.name === variable;
    case 'neg':
      return containsVariable(node.arg, variable);
    case 'bin':
      return containsVariable(node.l, variable) || containsVariable(node.r, variable);
    case 'call':
      return containsVariable(node.arg, variable);
  }
}

// ----------------------------------------------------------------------------
// Full simplification pass
// ----------------------------------------------------------------------------

export function simplify(node: SymNode): SymNode {
  switch (node.k) {
    case 'num':
    case 'sym':
      return node;
    case 'neg': {
      const arg = simplify(node.arg);
      if (arg.k === 'num') return { k: 'num', v: -arg.v };
      if (arg.k === 'neg') return arg.arg;
      return { k: 'neg', arg };
    }
    case 'bin': {
      const l = simplify(node.l);
      const r = simplify(node.r);
      switch (node.op) {
        case '+':
          return sadd(l, r);
        case '-':
          return ssub(l, r);
        case '*':
          return smul(l, r);
        case '/':
          return sdiv(l, r);
        case '^':
          return spow(l, r);
      }
    }
    case 'call': {
      const arg = simplify(node.arg);
      const call: SymNode = { k: 'call', fn: node.fn, arg };
      const numeric = evalNumeric(call, 'x', NaN);
      if (numeric !== null && !containsVariable(call, 'x')) {
        return { k: 'num', v: roundSig(numeric) };
      }
      return call;
    }
  }
}

// ----------------------------------------------------------------------------
// Numeric evaluation
// ----------------------------------------------------------------------------

export function evalNumeric(
  node: SymNode,
  variable: string,
  value: number
): number | null {
  try {
    const v = evalNumericThrow(node, variable, value);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}

function evalNumericThrow(node: SymNode, variable: string, value: number): number {
  switch (node.k) {
    case 'num':
      return node.v;
    case 'sym':
      if (node.name === variable) return value;
      if (node.name === 'pi' || node.name === 'π') return Math.PI;
      if (node.name === 'e') return Math.E;
      throw new Error(`Unknown symbol ${node.name}`);
    case 'neg':
      return -evalNumericThrow(node.arg, variable, value);
    case 'bin': {
      const l = evalNumericThrow(node.l, variable, value);
      const r = evalNumericThrow(node.r, variable, value);
      switch (node.op) {
        case '+':
          return l + r;
        case '-':
          return l - r;
        case '*':
          return l * r;
        case '/':
          if (r === 0) throw new Error('division by zero');
          return l / r;
        case '^': {
          const v = Math.pow(l, r);
          if (Number.isNaN(v)) throw new Error('domain');
          return v;
        }
      }
    }
    case 'call': {
      const a = evalNumericThrow(node.arg, variable, value);
      switch (node.fn) {
        case 'sin':
          return Math.sin(a);
        case 'cos':
          return Math.cos(a);
        case 'tan':
          return Math.tan(a);
        case 'sec':
          return 1 / Math.cos(a);
        case 'csc':
          return 1 / Math.sin(a);
        case 'cot':
          return Math.cos(a) / Math.sin(a);
        case 'asin':
          return Math.asin(a);
        case 'acos':
          return Math.acos(a);
        case 'atan':
          return Math.atan(a);
        case 'sinh':
          return Math.sinh(a);
        case 'cosh':
          return Math.cosh(a);
        case 'tanh':
          return Math.tanh(a);
        case 'asinh':
          return Math.asinh(a);
        case 'acosh':
          return Math.acosh(a);
        case 'atanh':
          return Math.atanh(a);
        case 'ln':
          return Math.log(a);
        case 'log':
          return Math.log10(a);
        case 'log2':
          return Math.log2(a);
        case 'exp':
          return Math.exp(a);
        case 'sqrt':
          return Math.sqrt(a);
        case 'cbrt':
          return Math.cbrt(a);
        case 'abs':
          return Math.abs(a);
        default:
          throw new Error(`Unknown function ${node.fn}`);
      }
    }
  }
}

// ----------------------------------------------------------------------------
// Pretty printing (precedence-aware, unicode where helpful)
// ----------------------------------------------------------------------------

const PREC = { add: 1, mul: 2, pow: 3, neg: 3.5, atom: 4 } as const;

export function renderSym(node: SymNode, parentPrec = 0): string {
  switch (node.k) {
    case 'num': {
      const s = numToStr(node.v);
      return node.v < 0 && parentPrec > 0 ? `(${s})` : s;
    }
    case 'sym':
      return node.name === 'pi' ? 'π' : node.name;
    case 'neg': {
      const inner = renderSym(node.arg, PREC.neg);
      const s = `-${inner}`;
      return PREC.neg < parentPrec ? `(${s})` : s;
    }
    case 'bin': {
      const prec = node.op === '+' || node.op === '-' ? PREC.add : node.op === '*' || node.op === '/' ? PREC.mul : PREC.pow;
      let out: string;
      if (node.op === '+') {
        out = `${renderSym(node.l, prec)} + ${renderSym(node.r, prec + 0.01)}`;
      } else if (node.op === '-') {
        out = `${renderSym(node.l, prec)} - ${renderSym(node.r, prec + 0.01)}`;
      } else if (node.op === '*') {
        out = `${renderSym(node.l, prec)}*${renderSym(node.r, prec + 0.01)}`;
      } else if (node.op === '/') {
        out = `${renderSym(node.l, prec)}/${renderSym(node.r, prec + 0.01)}`;
      } else {
        out = `${renderSym(node.l, prec + 0.01)}^${renderSym(node.r, prec)}`;
      }
      return prec < parentPrec ? `(${out})` : out;
    }
    case 'call':
      return `${node.fn}(${renderSym(node.arg, 0)})`;
  }
}

// ----------------------------------------------------------------------------
// SYMBOLIC DIFFERENTIATION
// ----------------------------------------------------------------------------

/** Rule name recorded per derivative for pedagogical output. */
export type DiffRule =
  | 'constant'
  | 'identity'
  | 'sum'
  | 'difference'
  | 'constant-multiple'
  | 'product'
  | 'quotient'
  | 'power'
  | 'chain'
  | 'exp'
  | 'ln'
  | 'trig'
  | 'inverse-trig'
  | 'hyperbolic'
  | 'inverse-hyperbolic';

export interface DerivStep {
  rule: DiffRule;
  title: string;
  /** sub-expression that was differentiated */
  sub: SymNode;
  /** derivative produced (unsimplified-ish) */
  result: SymNode;
  /** simplified derivative so far for the whole expression, when available */
  note?: string;
}

/**
 * Symbolic derivative d(node)/d(variable). Records derivation steps
 * (outermost-first) when `steps` array is provided.
 */
export function differentiate(
  node: SymNode,
  variable = 'x',
  steps?: DerivStep[]
): SymNode {
  const d = diff(node, variable, steps);
  return simplify(d);
}

function diff(node: SymNode, v: string, steps?: DerivStep[]): SymNode {
  const push = (rule: DiffRule, title: string, sub: SymNode, result: SymNode, note?: string) => {
    steps?.push({ rule, title, sub, result, note });
    return result;
  };

  switch (node.k) {
    case 'num':
      return NUM0;
    case 'sym':
      if (node.name === v) {
        push('identity', `Derivative of ${v}`, node, NUM1, `d/d${v}(${v}) = 1`);
        return NUM1;
      }
      return NUM0; // constant symbol (pi, e, other letters)
    case 'neg': {
      const darg = diff(node.arg, v, steps);
      return sneg(darg);
    }
    case 'bin': {
      const { op, l, r } = node;
      if (op === '+') {
        push('sum', 'Sum rule', node, NUM0, "(u + v)' = u' + v'");
        const dl = diff(l, v, steps);
        const dr = diff(r, v, steps);
        return sadd(dl, dr);
      }
      if (op === '-') {
        push('difference', 'Difference rule', node, NUM0, "(u - v)' = u' - v'");
        const dl = diff(l, v, steps);
        const dr = diff(r, v, steps);
        return ssub(dl, dr);
      }
      if (op === '*') {
        const lConst = !containsVariable(l, v);
        const rConst = !containsVariable(r, v);
        if (lConst && rConst) return NUM0;
        if (lConst) {
          push('constant-multiple', 'Constant multiple rule', node, NUM0, "(c·v)' = c·v'");
          return smul(l, diff(r, v, steps));
        }
        if (rConst) {
          push('constant-multiple', 'Constant multiple rule', node, NUM0, "(u·c)' = c·u'");
          return smul(r, diff(l, v, steps));
        }
        push('product', 'Product rule', node, NUM0, "(u·v)' = u'·v + u·v'");
        const dl = diff(l, v, steps);
        const dr = diff(r, v, steps);
        return sadd(smul(dl, r), smul(l, dr));
      }
      if (op === '/') {
        const lConst = !containsVariable(l, v);
        const rConst = !containsVariable(r, v);
        if (lConst && rConst) return NUM0;
        if (rConst) {
          push('constant-multiple', 'Constant denominator', node, NUM0, "(u/c)' = u'/c");
          return sdiv(diff(l, v, steps), r);
        }
        if (lConst) {
          // c / r -> c * r^-1 (power + chain)
          push('quotient', 'Reciprocal rule', node, NUM0, "(c/u)' = -c·u'/u²");
          const dr = diff(r, v, steps);
          return sneg(sdiv(smul(l, dr), spow(r, { k: 'num', v: 2 })));
        }
        push('quotient', 'Quotient rule', node, NUM0, "(u/v)' = (u'·v - u·v')/v²");
        const dl = diff(l, v, steps);
        const dr = diff(r, v, steps);
        return sdiv(ssub(smul(dl, r), smul(l, dr)), spow(r, { k: 'num', v: 2 }));
      }
      if (op === '^') {
        return diffPower(l, r, v, node, steps);
      }
      break;
    }
    case 'call':
      return diffCall(node, v, steps);
    default:
      return NUM0;
  }
  return NUM0;
}

function diffPower(
  base: SymNode,
  exp: SymNode,
  v: string,
  whole: SymNode,
  steps?: DerivStep[]
): SymNode {
  const baseHasV = containsVariable(base, v);
  const expHasV = containsVariable(exp, v);

  if (!baseHasV && !expHasV) return NUM0;

  if (!expHasV) {
    // exponent independent of v
    if (exp.k === 'num') {
      const n = exp.v;
      const reduced = spow(base, { k: 'num', v: n - 1 });
      const dbase = diff(base, v, steps);
      if (isNum(base)) return NUM0;
      const core = smul({ k: 'num', v: roundSig(n) }, reduced);
      const out = smul(core, dbase);
      pushStep(steps, 'power', `Power rule (n=${numToStr(n)})`, whole, out, `(u^n)' = n·u^(n-1)·u'`);
      return out;
    }
    // a^u where a is constant (not containing v) -> a^u * ln(a) * u'
    if (!baseHasV) {
      const du = diff(exp, v, steps);
      const lnA = { k: 'call' as const, fn: 'ln', arg: base };
      const out = smul(spow(base, exp), smul(lnA, du));
      pushStep(steps, 'chain', 'Constant-base exponential', whole, out, "(a^u)' = a^u·ln(a)·u'");
      return out;
    }
    // u^c where c is a constant symbol expression independent of v
    const du = diff(base, v, steps);
    const out = smul(exp, smul(spow(base, ssub(exp, NUM1)), du));
    pushStep(steps, 'power', 'Power rule', whole, out, "(u^c)' = c·u^(c-1)·u'");
    return out;
  }

  if (!baseHasV) {
    // a^u
    const du = diff(exp, v, steps);
    const lnA = { k: 'call' as const, fn: 'ln', arg: base };
    const out = smul(spow(base, exp), smul(lnA, du));
    pushStep(steps, 'chain', 'Constant-base exponential', whole, out, "(a^u)' = a^u·ln(a)·u'");
    return out;
  }

  // general case u^v:  u^v * (v'·ln(u) + v·u'/u)
  const du = diff(base, v, steps);
  const dv = diff(exp, v, steps);
  const lnU = { k: 'call' as const, fn: 'ln', arg: base };
  const out = smul(
    spow(base, exp),
    sadd(smul(dv, lnU), sdiv(smul(exp, du), base))
  );
  pushStep(steps, 'chain', 'General power rule (u^v)', whole, out, "(u^v)' = u^v·(v'·ln(u) + v·u'/u)");
  return out;
}

function pushStep(
  steps: DerivStep[] | undefined,
  rule: DiffRule,
  title: string,
  sub: SymNode,
  result: SymNode,
  note?: string
): void {
  steps?.push({ rule, title, sub, result, note });
}

function diffCall(node: { k: 'call'; fn: string; arg: SymNode }, v: string, steps?: DerivStep[]): SymNode {  const arg = node.arg;
  const fn = node.fn;
  const darg = diff(arg, v, steps); // chain-rule inner derivative
  const innerConst = !containsVariable(arg, v);

  // If argument doesn't contain v, whole call is constant.
  if (innerConst && !(isNum(arg) && false)) {
    // still safe: derivative of constant call is 0; but simplification will clean numerics
    if (isNum(arg) || isConstantSymbol(arg) || !containsVariable(arg, v)) {
      // call of a constant -> constant -> derivative 0,
      // unless it's an unknown symbol treated as independent constant: derivative 0 anyway.
      return NUM0;
    }
  }

  const wrap = (derivOuter: SymNode, rule: DiffRule, title: string, note: string): SymNode => {
    const out = smul(derivOuter, darg);
    pushStep(steps, rule, title, node, out, note);
    return out;
  };

  switch (fn) {
    case 'sin':
      return wrap({ k: 'call', fn: 'cos', arg }, 'trig', 'Derivative of sin', "sin' = cos · u'");
    case 'cos':
      return wrap(sneg({ k: 'call', fn: 'sin', arg }), 'trig', 'Derivative of cos', "cos' = -sin · u'");
    case 'tan':
      return wrap(spow({ k: 'call', fn: 'sec', arg }, { k: 'num', v: 2 }), 'trig', 'Derivative of tan', "tan' = sec² · u'");
    case 'sec':
      return wrap(smul({ k: 'call', fn: 'sec', arg }, { k: 'call', fn: 'tan', arg }), 'trig', 'Derivative of sec', "sec' = sec·tan · u'");
    case 'csc':
      return wrap(sneg(smul({ k: 'call', fn: 'csc', arg }, { k: 'call', fn: 'cot', arg })), 'trig', 'Derivative of csc', "csc' = -csc·cot · u'");
    case 'cot':
      return wrap(sneg(spow({ k: 'call', fn: 'csc', arg }, { k: 'num', v: 2 })), 'trig', 'Derivative of cot', "cot' = -csc² · u'");
    case 'asin':
      return wrap(sdiv(NUM1, { k: 'call' as const, fn: 'sqrt', arg: ssub(NUM1, spow(arg, { k: 'num', v: 2 })) }), 'inverse-trig', 'Derivative of arcsin', "asin' = u'/√(1-u²)");
    case 'acos':
      return wrap(sneg(sdiv(NUM1, { k: 'call' as const, fn: 'sqrt', arg: ssub(NUM1, spow(arg, { k: 'num', v: 2 })) })), 'inverse-trig', 'Derivative of arccos', "acos' = -u'/√(1-u²)");
    case 'atan':
      return wrap(sdiv(NUM1, sadd(NUM1, spow(arg, { k: 'num', v: 2 }))), 'inverse-trig', 'Derivative of arctan', "atan' = u'/(1+u²)");
    case 'sinh':
      return wrap({ k: 'call', fn: 'cosh', arg }, 'hyperbolic', 'Derivative of sinh', "sinh' = cosh · u'");
    case 'cosh':
      return wrap({ k: 'call', fn: 'sinh', arg }, 'hyperbolic', 'Derivative of cosh', "cosh' = sinh · u'");
    case 'tanh':
      return wrap(ssub(NUM1, spow({ k: 'call', fn: 'tanh', arg }, { k: 'num', v: 2 })), 'hyperbolic', 'Derivative of tanh', "tanh' = (1 - tanh²) · u'");
    case 'asinh':
      return wrap(sdiv(NUM1, { k: 'call' as const, fn: 'sqrt', arg: sadd(spow(arg, { k: 'num', v: 2 }), NUM1) }), 'inverse-hyperbolic', 'Derivative of arcsinh', "asinh' = u'/√(u²+1)");
    case 'acosh':
      return wrap(sdiv(NUM1, smul({ k: 'call' as const, fn: 'sqrt', arg: ssub(arg, NUM1) }, { k: 'call' as const, fn: 'sqrt', arg: sadd(arg, NUM1) })), 'inverse-hyperbolic', 'Derivative of arccosh', "acosh' = u'/(√(u-1)·√(u+1))");
    case 'atanh':
      return wrap(sdiv(NUM1, ssub(NUM1, spow(arg, { k: 'num', v: 2 }))), 'inverse-hyperbolic', 'Derivative of arctanh', "atanh' = u'/(1-u²)");
    case 'exp':
      return wrap({ k: 'call', fn: 'exp', arg }, 'exp', 'Derivative of exp', "exp' = exp(u) · u'");
    case 'ln':
      return wrap(sdiv(NUM1, arg), 'ln', 'Derivative of ln', "ln' = u'/u");
    case 'log': {
      // log10(u): ln(u)/ln(10)
      const out = sdiv(darg, smul(arg, { k: 'num', v: Math.LN10 }));
      pushStep(steps, 'ln', 'Derivative of log₁₀', node, out, "log' = u'/(u·ln 10)");
      return out;
    }
    case 'log2': {
      const out = sdiv(darg, smul(arg, { k: 'num', v: Math.LN2 }));
      pushStep(steps, 'ln', 'Derivative of log₂', node, out, "log₂' = u'/(u·ln 2)");
      return out;
    }
    case 'sqrt': {
      const out = sdiv(darg, smul({ k: 'num', v: 2 }, { k: 'call' as const, fn: 'sqrt', arg }));
      pushStep(steps, 'chain', 'Derivative of sqrt', node, out, "√u' = u'/(2√u)");
      return out;
    }
    case 'cbrt': {
      const out = sdiv(darg, smul({ k: 'num', v: 3 }, spow({ k: 'call' as const, fn: 'cbrt', arg }, { k: 'num', v: 2 })));
      pushStep(steps, 'chain', 'Derivative of cbrt', node, out, "∛u' = u'/(3·∛u²)");
      return out;
    }
    case 'abs': {
      // |u|' = sign(u)·u' ; sign(0) undefined; we emit u'/|u| * u simplified as (u/|u|)·u'
      const out = smul(sdiv(arg, { k: 'call' as const, fn: 'abs', arg }), darg);
      pushStep(steps, 'chain', 'Derivative of |u|', node, out, "|u|' = (u/|u|)·u'");
      return out;
    }
    default:
      // unknown function: leave symbolic derivative marker as 0? better keep numeric fallback
      return NUM0;
  }
}

// ----------------------------------------------------------------------------
// SYMBOLIC INTEGRATION
// ----------------------------------------------------------------------------

// Re-entrancy guard for u-substitution: prevents infinite mutual recursion
// between integrateSymbolic() and trySubstitutionPatterns().
let substitutionDepth = 0;
const MAX_SUBSTITUTION_DEPTH = 3;

export type IntegralStatus = 'exact' | 'failed';

export interface IndefiniteIntegralResult {
  status: IntegralStatus;
  /** F + C rendered; null when symbolic integration failed */
  expr: string | null;
  /** antiderivative node (without + C); null when failed */
  antiderivative: SymNode | null;
  steps: SymStep[];
  /** numeric cross-check at sample points (max abs diff of F' vs f) */
  verification: {
    checked: boolean;
    maxError: number | null;
    note: string;
  };
  /** fallback: numeric value over [a,b] if requested externally */
  error: string | null;
}

/** Linear decomposition: split sums, pull constants out. */
export function integrateSymbolic(
  nodeIn: SymNode,
  variable = 'x',
  steps?: SymStep[]
): SymNode | null {
  const node = simplify(nodeIn);
  const push = (title: string, detail: string, expressionState?: string) => {
    steps?.push({ title, detail, expressionState });
  };

  const v = variable;

  // Constant (no variable): ∫c dx = c·x
  if (!containsVariable(node, v)) {
    const out = smul(node, { k: 'sym', name: v });
    push('Constant rule', `∫${renderSym(node)} d${v} = ${renderSym(node)}·${v}`, renderSym(out));
    return out;
  }

  // Sum rule: ∫(u + w) = ∫u + ∫w ; Difference likewise
  if (node.k === 'bin' && (node.op === '+' || node.op === '-')) {
    const left = integrateSymbolic(node.l, v, steps);
    const right = integrateSymbolic(node.r, v, steps);
    if (left === null || right === null) return null;
    const out = node.op === '+' ? sadd(left, right) : ssub(left, right);
    push('Sum rule', `∫(u ${node.op} w) d${v} = ∫u d${v} ${node.op} ∫w d${v}`, renderSym(out));
    return out;
  }

  // Constant multiple: ∫c·u = c·∫u
  if (node.k === 'bin' && node.op === '*') {
    const { l, r } = node;
    const lConst = !containsVariable(l, v);
    const rConst = !containsVariable(r, v);
    if (lConst && !rConst) {
      const inner = integrateSymbolic(r, v, steps);
      if (inner === null) return null;
      const out = smul(l, inner);
      push('Constant multiple rule', `∫c·u d${v} = c·∫u d${v}`, renderSym(out));
      return out;
    }
    if (rConst && !lConst) {
      const inner = integrateSymbolic(l, v, steps);
      if (inner === null) return null;
      const out = smul(r, inner);
      push('Constant multiple rule', `∫u·c d${v} = c·∫u d${v}`, renderSym(out));
      return out;
    }
    // product of two variable factors: try simple patterns before giving up
    const prod = tryIntegrateProduct(l, r, v, steps);
    if (prod !== null) return prod;
    // ...then u-substitution before giving up (products often hide a u' factor)
    const substProd = trySubstitutionPatterns(node, v, steps);
    if (substProd !== null) return substProd;
    // constant multiple folded inside a product: c·u·w -> pull c out
    const innerConst = extractConstantFactor(node, v);
    if (innerConst !== null) {
      const rest = innerConst.rest;
      const integ = integrateSymbolic(rest, v, steps);
      if (integ !== null) return smul(innerConst.factor, integ);
    }
  }

  if (node.k === 'neg') {
    const inner = integrateSymbolic(node.arg, v, steps);
    if (inner === null) return null;
    return sneg(inner);
  }

  // Linearity for 1/(...) handled through power rule u^-1 below.

  // Simple substitution: ∫f(u)·u' dx patterns (e.g. 2x·cos(x²), e^u·u', u'/u, u'/√u, u'·u^n)
  const subst = trySubstitutionPatterns(node, v, steps);
  if (subst !== null) return subst;

  const table = integrateTable(node, v, steps);
  if (table !== null) return table;

  return null;
}

function tryIntegrateProduct(l: SymNode, r: SymNode, v: string, steps?: SymStep[]): SymNode | null {
  // already-constant cases handled by caller; here both sides contain v
  // e.g. x * x -> x^2 handled by combining powers
  const combined = combinePowers(l, r, v);
  if (combined !== null) {
    return integrateSymbolic(combined, v, steps);
  }
  return null;
}

// numeric factor that may sit anywhere inside a product; numeric constants
// hidden inside trig calls etc. are not pulled out.
function extractConstantFactor(node: SymNode, v: string): { factor: SymNode; rest: SymNode } | null {
  if (node.k !== 'bin' || node.op !== '*') return null;
  let factor: SymNode = NUM1;
  const restParts: SymNode[] = [];
  const walk = (n: SymNode): void => {
    if (n.k === 'bin' && n.op === '*') {
      walk(n.l);
      walk(n.r);
      return;
    }
    if (!containsVariable(n, v) && n.k === 'num') {
      factor = smul(factor, n);
      return;
    }
    restParts.push(n);
  };
  walk(node);
  if (isNum(factor, 1)) return null;
  let rest: SymNode = NUM1;
  for (const p of restParts) rest = smul(rest, p);
  if (isNum(rest, 1) || !containsVariable(rest, v)) return null;
  return { factor, rest };
}

/** x^a * x^b -> x^(a+b) when both are powers of the same base. */
function combinePowers(l: SymNode, r: SymNode, v: string): SymNode | null {
  const asPow = (n: SymNode): { base: SymNode; exp: SymNode } | null => {
    if (n.k === 'bin' && n.op === '^') return { base: n.l, exp: n.r };
    if (containsVariable(n, v)) return { base: n, exp: NUM1 };
    return null;
  };
  const a = asPow(l);
  const b = asPow(r);
  if (!a || !b) return null;
  if (!symEq(a.base, b.base)) return null;
  // exponents must be constant
  if (containsVariable(a.exp, v) || containsVariable(b.exp, v)) return null;
  const expSum = simplify(sadd(a.exp, b.exp));
  return spow(a.base, expSum);
}

// ---- Simple u-substitution patterns --------------------------------------
// Detect ∫f(u)·u' dx where u' is (symbolically) a constant multiple of the
// derivative of some subexpression u appearing inside f. We search candidate
// inner expressions u inside `node`, compute u', and check whether
// node / u' (symbolically simplified) no longer contains u'... this is complex;
// instead we verify numerically: node == f(u)·u' by testing the quotient
// node/u' evaluated at sample points depends only on u. Simpler robust route:
// numeric verification of candidate antiderivative F via differentiation.
// --------------------------------------------------------------------------

interface SubstCandidate {
  inner: SymNode;
}

function collectInnerCandidates(node: SymNode, v: string, acc: SymNode[]): SymNode[] {
  switch (node.k) {
    case 'num':
    case 'sym':
      break;
    case 'neg':
      collectInnerCandidates(node.arg, v, acc);
      break;
    case 'bin':
      if (containsVariable(node, v) && node.op !== '^') acc.push(node);
      // inner expression of a power f(...)^n is itself a substitution candidate
      if (node.op === '^' && containsVariable(node.l, v)) acc.push(node.l);
      collectInnerCandidates(node.l, v, acc);
      collectInnerCandidates(node.r, v, acc);
      break;
    case 'call':
      if (containsVariable(node, v)) acc.push(node); // the call itself (e.g. sin(x)) can be u
      if (containsVariable(node.arg, v)) acc.push(node.arg);
      collectInnerCandidates(node.arg, v, acc);
      break;
  }
  return acc;
}

function trySubstitutionPatterns(
  node: SymNode,
  v: string,
  steps?: SymStep[]
): SymNode | null {
  if (substitutionDepth >= MAX_SUBSTITUTION_DEPTH) return null;
  // First split a constant numeric factor out of any nested product.
  const cf = extractConstantFactor(node, v);
  const multiplier0 = cf ? cf.factor : NUM1;
  const base = cf ? cf.rest : node;
  const nodeS = simplify(base);
  // Split off constant multiplier first
  let multiplier: SymNode = multiplier0;
  let rest = nodeS;
  if (nodeS.k === 'bin' && nodeS.op === '*') {
    if (!containsVariable(nodeS.l, v)) {
      multiplier = smul(multiplier, nodeS.l);
      rest = nodeS.r;
    } else if (!containsVariable(nodeS.r, v)) {
      multiplier = smul(multiplier, nodeS.r);
      rest = nodeS.l;
    }
  }

  const candidates = collectInnerCandidates(rest, v, []);
  // also consider the whole `rest` as inner expression u
  candidates.push(rest);

  for (const inner of candidates) {
    if (!containsVariable(inner, v) || symEq(inner, { k: 'sym', name: v })) continue;
    const du = simplify(differentiate(inner, v));
    if (isNum(du, 0)) continue;
    // remaining factor after removing f(u) part: check rest = g(u) * du
    // Build quotient q = rest / du, then test whether q depends on v only through u.
    // du may itself carry a constant factor c; then rest/u'-hit = q(u)/c, and
    // ∫ rest dx = c-scaled... we fold 1/c into the multiplier.
    let quotient: SymNode;
    let duScale: SymNode = NUM1;
    const duConst = extractConstantFactor(du, v);
    if (duConst !== null) {
      // du = c * du'  where du' still contains v
      quotient = simplify(sdiv(rest, duConst.rest));
      duScale = sdiv(NUM1, duConst.factor);
    } else if (du.k === 'num' && du.v !== 0) {
      quotient = simplify(sdiv(rest, NUM1));
      duScale = sdiv(NUM1, du);
    } else {
      quotient = simplify(sdiv(rest, du));
    }
    if (quotientReferencesOnlyViaU(quotient, inner, v)) {
      // q(u) = quotient with u := inner; integrate w.r.t. u
      const qInU = replaceWithU(quotient, inner, v);
      substitutionDepth++;
      const antiderivInU = integrateSymbolic(qInU, 'u', steps);
      substitutionDepth--;
      if (antiderivInU !== null) {
        const back = substitute(antiderivInU, 'u', inner);
        const out = smul(smul(multiplier, duScale), simplify(back));
        steps?.push({
          title: 'u-substitution',
          detail: `Let u = ${renderSym(inner)}; du = ${renderSym(du)} d${v}; ∫… = ∫q(u) du`,
          expressionState: renderSym(out),
        });
        const dCheck = simplify(differentiate(simplify(back), v));
        // numeric verification
        if (verifyAntiderivative(node, out, v) || verifyAntiderivative(node, simplify(back), v) || verifyAntiderivative(rest, simplify(back), v) || verifyAntiderivative(rest, dCheck, v)) return out;
      }
    }
  }
  return null;
}

/** Replace occurrences of `inner` inside `quotient` with a fresh symbol u. */
function replaceWithU(quotient: SymNode, inner: SymNode, _v: string): SymNode {
  const U: SymNode = { k: 'sym', name: 'u' };
  const replace = (n: SymNode): SymNode => {
    if (symEq(n, inner)) return U;
    switch (n.k) {
      case 'num':
      case 'sym':
        return n;
      case 'neg':
        return { k: 'neg', arg: replace(n.arg) };
      case 'bin':
        return { k: 'bin', op: n.op, l: replace(n.l), r: replace(n.r) };
      case 'call':
        return { k: 'call', fn: n.fn, arg: replace(n.arg) };
    }
  };
  return replace(quotient);
}

/** Check q depends on v only inside occurrences of `inner`. */
function quotientReferencesOnlyViaU(q: SymNode, inner: SymNode, v: string): boolean {
  const U: SymNode = { k: 'sym', name: '__u__' };
  const replaced = replaceWithUNamed(q, inner, U);
  return !containsVariable(replaced, v);
}

function replaceWithUNamed(q: SymNode, inner: SymNode, U: SymNode): SymNode {
  const replace = (n: SymNode): SymNode => {
    if (symEq(n, inner)) return U;
    switch (n.k) {
      case 'num':
      case 'sym':
        return n;
      case 'neg':
        return { k: 'neg', arg: replace(n.arg) };
      case 'bin':
        return { k: 'bin', op: n.op, l: replace(n.l), r: replace(n.r) };
      case 'call':
        return { k: 'call', fn: n.fn, arg: replace(n.arg) };
    }
  };
  return replace(q);
}

/** Numeric verification: d/dv F(v) ≈ node at sample points. */
export function verifyAntiderivative(
  integrand: SymNode,
  antiderivative: SymNode,
  variable: string
): boolean {
  const samples = [0.31, 0.73, 1.17, 1.91, 2.63, -0.47, -1.29];
  let checked = 0;
  for (const s of samples) {
    const f = evalNumeric(integrand, variable, s);
    const d = evalNumeric(simplify(differentiate(antiderivative, variable)), variable, s);
    if (f === null || d === null) continue;
    const scale = Math.max(1, Math.abs(f), Math.abs(d));
    if (Math.abs(f - d) > 1e-5 * scale) return false;
    checked++;
    if (checked >= 3) return true;
  }
  return checked >= 1;
}

// ---- Basic integration table --------------------------------------------

function integrateTable(node: SymNode, v: string, steps?: SymStep[]): SymNode | null {
  const push = (title: string, detail: string, expressionState?: string) => {
    steps?.push({ title, detail, expressionState });
  };
  const V: SymNode = { k: 'sym', name: v };

  // ∫ x dx style: bare variable
  if (symEq(node, V)) {
    const out = spow(V, { k: 'num', v: 2 }); // /2 handled below
    const half = sdiv(out, { k: 'num', v: 2 });
    push('Power rule', `∫${v} d${v} = ${v}²/2`, renderSym(half));
    return half;
  }

  // ∫ u^n du where base is exactly v (constant integer/rational exponent != -1)
  if (node.k === 'bin' && node.op === '^' && symEq(node.l, V)) {
    const exp = node.r;
    if (!containsVariable(exp, v)) {
      if (isNum(exp, -1)) {
        const out = { k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: V } };
        push('Reciprocal rule', `∫${v}⁻¹ d${v} = ln|${v}|`, renderSym(out));
        return out;
      }
      const n1 = sadd(exp, NUM1);
      const out = sdiv(spow(V, n1), n1);
      push('Power rule', `∫${v}^n d${v} = ${v}^(n+1)/(n+1)`, renderSym(out));
      return out;
    }
  }

  // ∫ v^-1 forms written as 1/v or 1/(...)
  if (node.k === 'bin' && node.op === '/') {
    // 1/v -> ln|v|
    if (isNum(node.l, 1) && symEq(node.r, V)) {
      const out = { k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: V } };
      push('Reciprocal rule', `∫1/${v} d${v} = ln|${v}|`, renderSym(out));
      return out;
    }
    // u' / u style is handled by substitution; constant numerator over linear handled below
    // ∫ 1/(a*v + b) -> (1/a) ln|a*v + b|
    const lin = matchLinear(node.r, v);
    if (isNum(node.l, 1) && lin) {
      const out = sdiv({ k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: node.r } }, lin.a);
      push('Linear reciprocal', `∫1/(a·${v}+b) d${v} = (1/a)·ln|a·${v}+b|`, renderSym(out));
      return out;
    }
    // ∫ c/(a v + b) -> (c/a) ln|a v + b|
    if (!containsVariable(node.l, v) && lin) {
      const out = smul(sdiv(node.l, lin.a), { k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: node.r } });
      push('Linear reciprocal', `∫c/(a·${v}+b) d${v} = (c/a)·ln|a·${v}+b|`, renderSym(out));
      return out;
    }
  }

  // power-of-linear: ∫ (a v + b)^n dv = (a v + b)^(n+1) / (a (n+1))   [n != -1]
  // and linear-argument trig/exp handled via substitution fallback
  const linPow = matchPowerOfLinear(node, v);
  if (linPow) {
    const { inner, a, n } = linPow;
    if (isNum(n, -1)) {
      const out = sdiv({ k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: inner } }, a);
      push('Linear reciprocal', `∫(a·${v}+b)⁻¹ d${v} = (1/a)·ln|a·${v}+b|`, renderSym(out));
      return out;
    }
    const n1 = sadd(n, NUM1);
    const out = sdiv(spow(inner, n1), smul(a, n1));
    push('Power rule + linear substitution', `∫(a·${v}+b)^n d${v} = (a·${v}+b)^(n+1)/(a·(n+1))`, renderSym(out));
    return out;
  }

  // ∫f(v) dv for linear-argument calls: sin(av+b), cos, exp, sinh, cosh, 1/(av+b)^... etc.
  if (node.k === 'call') {
    const lin = matchLinear(node.arg, v);
    const duFactor = lin ? lin.a : null;
    const scale = (antideriv: SymNode): SymNode =>
      duFactor ? sdiv(antideriv, duFactor) : antideriv;
    const u = node.arg;
    switch (node.fn) {
      case 'sin':
        return lin ? sneg(scale({ k: 'call' as const, fn: 'cos', arg: u })) : null;
      case 'cos':
        return lin ? scale({ k: 'call' as const, fn: 'sin', arg: u }) : null;
      case 'tan': {
        // ∫tan(u) du = -ln|cos(u)| ; linear arg scales by 1/a
        if (!lin) return null;
        const out = sneg(sdiv({ k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: { k: 'call' as const, fn: 'cos', arg: u } } }, duFactor!));
        push('Trig integral', `∫tan(u) du = -ln|cos(u)|`, renderSym(out));
        return out;
      }
      case 'sec': {
        if (!lin) return null;
        // ∫sec(u) du = ln|sec(u) + tan(u)|
        const out = sdiv({ k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: sadd({ k: 'call' as const, fn: 'sec', arg: u }, { k: 'call' as const, fn: 'tan', arg: u }) } }, duFactor!);
        push('Trig integral', `∫sec(u) du = ln|sec(u) + tan(u)|`, renderSym(out));
        return out;
      }
      case 'csc': {
        if (!lin) return null;
        const out = sneg(sdiv({ k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: sadd({ k: 'call' as const, fn: 'csc', arg: u }, { k: 'call' as const, fn: 'cot', arg: u }) } }, duFactor!));
        push('Trig integral', `∫csc(u) du = -ln|csc(u) + cot(u)|`, renderSym(out));
        return out;
      }
      case 'cot': {
        if (!lin) return null;
        const out = sdiv({ k: 'call' as const, fn: 'ln', arg: { k: 'call' as const, fn: 'abs', arg: { k: 'call' as const, fn: 'sin', arg: u } } }, duFactor!);
        push('Trig integral', `∫cot(u) du = ln|sin(u)|`, renderSym(out));
        return out;
      }
      case 'sec^2':
        return null;
      case 'exp':
        return lin ? scale({ k: 'call' as const, fn: 'exp', arg: u }) : null;
      case 'sinh':
        return lin ? scale({ k: 'call' as const, fn: 'cosh', arg: u }) : null;
      case 'cosh':
        return lin ? scale({ k: 'call' as const, fn: 'sinh', arg: u }) : null;
      case 'ln': {
        // ∫ln(u) du with linear u = a v + b: u ln(u) - u scaled by 1/a
        if (!lin) return null;
        const out = sdiv(ssub(smul(u, { k: 'call' as const, fn: 'ln', arg: u }), u), duFactor!);
        push('Integration by parts', `∫ln(u) du = u·ln(u) - u`, renderSym(out));
        return out;
      }
      case 'sqrt': {
        // ∫sqrt(a v + b) dv = (2/3a)(a v + b)^(3/2)
        if (!lin) return null;
        const out = smul(sdiv({ k: 'num' as const, v: 2 }, smul({ k: 'num' as const, v: 3 }, duFactor!)), spow(u, { k: 'num' as const, v: 1.5 }));
        push('Power rule + linear substitution', `∫√u du = (2/3)u^(3/2)`, renderSym(out));
        return out;
      }
      case 'asin':
        if (!lin) return null;
        return null; // leave to numeric
      default:
        return null;
    }
  }

  // tan/sec^2 etc. expressed as bin '^' on calls:
  // sec(u)^2 -> ∫sec² = tan(u)/a ; csc(u)^2 -> -cot(u)/a ; tan(u)^2 -> tan(u)/a - u/a...
  if (node.k === 'bin' && node.op === '^' && node.l.k === 'call' && isNum(node.r, 2)) {
    const innerCall = node.l;
    const lin = matchLinear(innerCall.arg, v);
    if (lin) {
      if (innerCall.fn === 'sec') {
        const out = sdiv({ k: 'call' as const, fn: 'tan', arg: innerCall.arg }, lin.a);
        push('Trig integral', `∫sec²(u) du = tan(u)/a`, renderSym(out));
        return out;
      }
      if (innerCall.fn === 'csc') {
        const out = sneg(sdiv({ k: 'call' as const, fn: 'cot', arg: innerCall.arg }, lin.a));
        push('Trig integral', `∫csc²(u) du = -cot(u)/a`, renderSym(out));
        return out;
      }
      if (innerCall.fn === 'tan') {
        // ∫tan²(u) du = tan(u)/a - u/a   (u = a v + b -> u/a = v + b/a)
        const out = ssub(sdiv({ k: 'call' as const, fn: 'tan', arg: innerCall.arg }, lin.a), sdiv(innerCall.arg, lin.a));
        push('Trig integral', `∫tan²(u) du = tan(u)/a - u/a`, renderSym(out));
        return out;
      }
      if (innerCall.fn === 'cos') {
        // ∫cos²(a v + b) dv = v/2 + sin(2u)/(4a)
        const halfV = sdiv(V, { k: 'num' as const, v: 2 });
        const sin2u = { k: 'call' as const, fn: 'sin', arg: smul({ k: 'num' as const, v: 2 }, innerCall.arg) };
        const out = sadd(halfV, sdiv(sin2u, smul({ k: 'num' as const, v: 4 }, lin.a)));
        push('Trig integral', `∫cos²(u) du = u/2 + sin(2u)/4`, renderSym(out));
        return out;
      }
      if (innerCall.fn === 'sin') {
        // ∫sin²(a v + b) dv = v/2 - sin(2u)/(4a)
        const halfV = sdiv(V, { k: 'num' as const, v: 2 });
        const sin2u = { k: 'call' as const, fn: 'sin', arg: smul({ k: 'num' as const, v: 2 }, innerCall.arg) };
        const out = ssub(halfV, sdiv(sin2u, smul({ k: 'num' as const, v: 4 }, lin.a)));
        push('Trig integral', `∫sin²(u) du = u/2 - sin(2u)/4`, renderSym(out));
        return out;
      }
    }
  }

  // ∫ e^v dv (e^v written with base 'e' symbol and exponent v, or linear arg)
  if (node.k === 'bin' && node.op === '^' && isConstantSymbol(node.l) && (node.l as { name: string }).name === 'e') {
    const exp = node.r;
    if (symEq(exp, V)) {
      const out = spow(E_CONST, V);
      push('Exponential', `∫e^${v} d${v} = e^${v}`, renderSym(out));
      return out;
    }
    const lin = matchLinear(exp, v);
    if (lin) {
      const out = sdiv(spow(E_CONST, exp), lin.a);
      push('Exponential', `∫e^(a·${v}+b) d${v} = e^(a·${v}+b)/a`, renderSym(out));
      return out;
    }
    // e^(nonlinear) -> substitution fallback
  }

  // ∫ a^v dv -> a^v / ln(a)
  if (node.k === 'bin' && node.op === '^' && !containsVariable(node.l, v) && symEq(node.r, V)) {
    const a = node.l;
    if (!(a.k === 'sym' && a.name === 'e')) {
      const out = sdiv(spow(a, V), { k: 'call' as const, fn: 'ln', arg: a });
      push('Exponential', `∫a^${v} d${v} = a^${v}/ln(a)`, renderSym(out));
      return out;
    }
  }

  return null;
}

interface LinearMatch {
  inner: SymNode;
  a: SymNode; // coefficient of v
  b: SymNode; // constant offset
}

/** Match inner == a*v + b with a,b not containing v. */
function matchLinear(inner: SymNode, v: string): LinearMatch | null {
  const s = simplify(inner);
  // strip neg
  const node = s;
  // b + a*v / a*v + b / v / v + b / b + v / a*v / -(a*v + b)...
  // constant offset b:
  // decompose into (parts containing v) + (constant parts)
  const { varPart, constPart } = splitConstant(s, v);
  if (!containsVariable(varPart, v)) return null;
  // varPart must be a*v with constant a
  const a = extractLinearCoeff(varPart, v);
  if (a === null) return null;
  return { inner, a, b: constPart };
}

function splitConstant(n: SymNode, v: string): { varPart: SymNode; constPart: SymNode } {
  if (!containsVariable(n, v)) return { varPart: NUM0, constPart: n };
  if (n.k === 'bin' && n.op === '+') {
    const l = splitConstant(n.l, v);
    const r = splitConstant(n.r, v);
    return { varPart: sadd(l.varPart, r.varPart), constPart: sadd(l.constPart, r.constPart) };
  }
  if (n.k === 'bin' && n.op === '-') {
    const l = splitConstant(n.l, v);
    const r = splitConstant(n.r, v);
    return { varPart: ssub(l.varPart, r.varPart), constPart: ssub(l.constPart, r.constPart) };
  }
  return { varPart: n, constPart: NUM0 };
}

function extractLinearCoeff(varPart: SymNode, v: string): SymNode | null {
  // varPart must equal a * v or v * a or v or -v
  const s = simplify(varPart);
  if (symEq(s, { k: 'sym', name: v })) return NUM1;
  if (s.k === 'neg' && symEq(s.arg, { k: 'sym', name: v })) return { k: 'num', v: -1 };
  if (s.k === 'bin' && s.op === '*') {
    const lv = containsVariable(s.l, v);
    const rv = containsVariable(s.r, v);
    if (lv && !rv && symEq(s.r, { k: 'sym', name: v })) return s.l;
    if (rv && !lv && symEq(s.l, { k: 'sym', name: v })) return s.r;
  }
  return null;
}

interface PowerOfLinear {
  inner: SymNode;
  a: SymNode;
  n: SymNode;
}

function matchPowerOfLinear(node: SymNode, v: string): PowerOfLinear | null {
  // node = (a v + b)^n , n constant, OR plain linear a v + b (n=1), OR 1/(linear) handled elsewhere
  let base: SymNode;
  let n: SymNode;
  if (node.k === 'bin' && node.op === '^') {
    base = node.l;
    n = node.r;
    if (containsVariable(n, v)) return null;
  } else {
    base = node;
    n = NUM1;
  }
  const lin = matchLinear(base, v);
  if (!lin) return null;
  // avoid re-matching bare v (handled) and plain linear with n=1 when node itself isn't a power
  if (symEq(lin.a, NUM0)) return null;
  // numeric n check
  return { inner: base, a: lin.a, n };
}

// ----------------------------------------------------------------------------
// Public API
// ----------------------------------------------------------------------------

export function indefiniteIntegral(
  raw: string,
  variable = 'x',
  angleMode: 'DEG' | 'RAD' | 'GRAD' = 'RAD'
): IndefiniteIntegralResult {
  const parsed = parseSymbolic(raw, variable, angleMode);
  if (!parsed.ok) {
    return {
      status: 'failed',
      expr: null,
      antiderivative: null,
      steps: [],
      verification: { checked: false, maxError: null, note: 'Parse error' },
      error: parsed.error,
    };
  }
  const steps: SymStep[] = [];
  const antiderivativeRaw = integrateSymbolic(parsed.node, variable, steps);
  if (antiderivativeRaw === null) {
    return {
      status: 'failed',
      expr: null,
      antiderivative: null,
      steps,
      verification: {
        checked: false,
        maxError: null,
        note: 'No elementary closed form found; use numerical integration for a definite value.',
      },
      error: 'Could not find an elementary antiderivative.',
    };
  }
  const F = simplify(antiderivativeRaw);
  // numeric self-verification: F'(x) ≈ f(x)
  const verification = verifyNumeric(F, parsed.node, variable);
  return {
    status: 'exact',
    expr: `${renderSym(F)} + C`,
    antiderivative: F,
    steps,
    verification,
    error: null,
  };
}

function verifyNumeric(
  F: SymNode,
  integrand: SymNode,
  variable: string
): { checked: boolean; maxError: number | null; note: string } {
  const Fp = simplify(differentiate(F, variable));
  const samples = [0.31, 0.73, 1.17, 1.91, 2.63, -0.47, -1.29, 3.7];
  let maxError: number | null = null;
  let checked = 0;
  for (const s of samples) {
    const f = evalNumeric(integrand, variable, s);
    const d = evalNumeric(Fp, variable, s);
    if (f === null || d === null) continue;
    const scale = Math.max(1, Math.abs(f), Math.abs(d));
    const err = Math.abs(f - d) / scale;
    maxError = maxError === null ? err : Math.max(maxError, err);
    checked++;
  }
  if (checked === 0) {
    return { checked: false, maxError: null, note: 'Could not numerically verify (domain restrictions).' };
  }
  const ok = (maxError ?? 1) < 1e-4;
  return {
    checked: true,
    maxError,
    note: ok
      ? `Verified numerically: d/d${variable}(F) ≈ f at ${checked} sample points (max rel. error ${maxError!.toExponential(2)}).`
      : `Warning: numeric check disagreed (max rel. error ${maxError!.toExponential(2)}); inspect result.`,
  };
}

// ----------------------------------------------------------------------------
// HIGHER-ORDER DERIVATIVES + TAYLOR / MACLAURIN SERIES
// ----------------------------------------------------------------------------

export function nthSymbolicDerivative(node: SymNode, variable: string, order: number): SymNode {
  let cur = node;
  const n = Math.max(0, Math.trunc(order));
  for (let i = 0; i < n; i++) cur = differentiate(cur, variable);
  return cur;
}

export interface TaylorResult {
  /** polynomial expression string */
  expr: string;
  /** polynomial node */
  poly: SymNode;
  /** center a */
  center: number;
  order: number;
  /** true when original is itself a polynomial and series terminates exactly */
  exact: boolean;
  /** rendered coefficient list c_k for (x-a)^k / k! */
  coefficients: number[];
  /** rendered term strings */
  terms: string[];
  /** remainder estimate |R_n| bound at requested order via Lagrange numeric check */
  errorNote: string;
}

/**
 * Exact Taylor polynomial: uses symbolic derivatives when available,
 * falls back to numeric finite-difference sampling of f^{(k)}(a).
 */
export function taylorSeries(
  raw: string,
  variable: string,
  center: number,
  order: number,
  angleMode: 'DEG' | 'RAD' | 'GRAD' = 'RAD'
): { ok: true; result: TaylorResult } | { ok: false; error: string } {
  const parsed = parseSymbolic(raw, variable, angleMode);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const n = Math.max(0, Math.min(24, Math.trunc(order)));
  const a = center;

  let cur: SymNode = parsed.node;
  const coeffs: number[] = [];
  let symbolicOK = true;
  const parts: SymNode[] = [];

  for (let k = 0; k <= n; k++) {
    // k-th derivative symbolically
    let dk: SymNode | null = null;
    try {
      dk = simplify(cur);
    } catch {
      dk = null;
    }
    let ck: number | null = null;
    if (dk !== null) {
      const val = evalNumeric(dk, variable, a);
      if (val !== null) ck = val / factorial(k);
    }
    if (ck === null) {
      symbolicOK = false;
      ck = numericDerivativeAt(parsed.node, variable, a, k) / factorial(k);
    }
    coeffs.push(ck);

    // build symbolic term when we have symbolic dk numeric at a
    const shifted: SymNode =
      a === 0
        ? { k: 'sym', name: variable }
        : { k: 'bin', op: '-', l: { k: 'sym', name: variable }, r: { k: 'num', v: a } };
    if (Number.isFinite(ck)) {
      const term: SymNode =
        k === 0
          ? { k: 'num', v: roundSig(ck) }
          : smul({ k: 'num', v: roundSig(ck) }, spow(shifted, { k: 'num', v: k }));
      parts.push(term);
    }

    // next derivative
    try {
      cur = differentiate(cur, variable);
    } catch {
      cur = NUM0;
    }
  }

  let poly: SymNode = NUM0;
  for (const p of parts) poly = sadd(poly, p);
  poly = simplify(poly);

  // detect exactness: symbolic remainder f^{(n+1)} == 0
  let exact = symbolicOK;
  if (exact) {
    const next = simplify(cur);
    const val = evalNumeric(next, variable, a);
    // polynomial of degree <= n has (n+1)th derivative identically zero
    const isZeroFn = isIdenticallyZero(next);
    exact = isZeroFn || (val === 0 && !containsVariable(next, variable));
  }

  const shiftStr = a === 0 ? variable : `(${variable} - ${numToStr(a)})`;
  const terms = coeffs.map((c, k) => {
    const ck = roundSig(c, 10);
    if (k === 0) return numToStr(ck);
    const coef = numToStr(ck);
    return k === 1 ? `${coef}*${shiftStr}` : `${coef}*${shiftStr}^${k}`;
  });

  return {
    ok: true,
    result: {
      expr: renderSym(poly),
      poly,
      center: a,
      order: n,
      exact,
      coefficients: coeffs.map((c) => roundSig(c, 10)),
      terms,
      errorNote:
        `Coefficients c_k = f⁽ᵏ⁾(${numToStr(a)})/k!. ` +
        (exact ? 'Exact polynomial match.' : `Truncation remainder O((${shiftStr})^${n + 1}); verify convergence.`),
    },
  };
}

function isIdenticallyZero(n: SymNode): boolean {
  if (isNum(n, 0)) return true;
  const s = simplify(n);
  return isNum(s, 0);
}

function factorial(n: number): number {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}

/** Numeric nth derivative via central finite differences (fallback). */
export function numericDerivativeAt(
  f: SymNode | ((x: number) => number | null),
  variableOrPoint: string | number,
  point?: number,
  order = 1
): number {
  // overloads: (node, variable, point, order) | (fn, point, order)
  let fn: (x: number) => number | null;
  let x0: number;
  if (typeof f === 'function') {
    fn = f;
    x0 = variableOrPoint as number;
  } else {
    const variable = variableOrPoint as string;
    const at = point ?? 0;
    fn = (x) => evalNumeric(f, variable, x);
    x0 = at;
  }
  const n = Math.max(0, Math.trunc(order));
  if (n === 0) {
    const v = fn(x0);
    return v ?? NaN;
  }
  const h = n <= 2 ? 1e-3 : 1.5e-2;
  let sum = 0;
  const binom = (nn: number, kk: number): number => {
    let res = 1;
    for (let i = 1; i <= kk; i++) res = (res * (nn - i + 1)) / i;
    return res;
  };
  for (let k = 0; k <= n; k++) {
    const pt = fn(x0 + (n / 2 - k) * h);
    if (pt === null) return NaN;
    sum += (k % 2 === 0 ? 1 : -1) * binom(n, k) * pt;
  }
  return sum / Math.pow(h, n);
}

// ----------------------------------------------------------------------------
// NUMERICAL DEFINITE INTEGRATION (multiple rules)
// ----------------------------------------------------------------------------

export type NumericRule = 'simpson' | 'trapezoid' | 'midpoint' | 'left-riemann' | 'right-riemann';

export interface DefiniteIntegralResult {
  value: number;
  rule: NumericRule;
  intervals: number;
  errorEstimate: number | null;
  /** for simpson: |I_{2n} - I_n| / 15 Richardson estimate */
  note: string;
}

function sampleF(fn: (x: number) => number | null, x: number): number {
  const v = fn(x);
  if (v === null || !Number.isFinite(v)) throw new Error(`f not finite at x=${x}`);
  return v;
}

export function definiteIntegralNumeric(
  fn: (x: number) => number | null,
  a: number,
  b: number,
  rule: NumericRule = 'simpson',
  intervals = 200
): DefiniteIntegralResult {
  if (a === b) return { value: 0, rule, intervals: 0, errorEstimate: 0, note: 'Empty interval.' };
  // reversed bounds
  if (a > b) {
    const rev = definiteIntegralNumeric(fn, b, a, rule, intervals);
    return { ...rev, value: -rev.value };
  }
  const nRaw = Math.max(1, Math.trunc(intervals));
  const n = rule === 'simpson' ? (nRaw % 2 === 0 ? nRaw : nRaw + 1) : nRaw;
  const h = (b - a) / n;

  if (rule === 'simpson') {
    // adaptive Simpson with Richardson error estimate
    const whole = simpsonRange(fn, a, b, n);
    const half = simpsonRange(fn, a, b, n * 2);
    const value = half;
    const errorEstimate = Math.abs(half - whole) / 15;
    return { value, rule, intervals: n * 2, errorEstimate, note: `Simpson + Richardson; h=${h / 2}` };
  }

  let sum = 0;
  if (rule === 'trapezoid') {
    sum = 0.5 * sampleF(fn, a) + 0.5 * sampleF(fn, b);
    for (let i = 1; i < n; i++) sum += sampleF(fn, a + i * h);
    return { value: sum * h, rule, intervals: n, errorEstimate: null, note: `Trapezoid, n=${n}` };
  }
  if (rule === 'midpoint') {
    for (let i = 0; i < n; i++) sum += sampleF(fn, a + (i + 0.5) * h);
    return { value: sum * h, rule, intervals: n, errorEstimate: null, note: `Midpoint, n=${n}` };
  }
  if (rule === 'left-riemann') {
    for (let i = 0; i < n; i++) sum += sampleF(fn, a + i * h);
    return { value: sum * h, rule, intervals: n, errorEstimate: null, note: `Left Riemann, n=${n}` };
  }
  // right-riemann
  for (let i = 1; i <= n; i++) sum += sampleF(fn, a + i * h);
  return { value: sum * h, rule, intervals: n, errorEstimate: null, note: `Right Riemann, n=${n}` };
}

function simpsonRange(fn: (x: number) => number | null, a: number, b: number, n: number): number {
  const h = (b - a) / n;
  let sum = sampleF(fn, a) + sampleF(fn, b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * sampleF(fn, a + i * h);
  }
  return (sum * h) / 3;
}

// ----------------------------------------------------------------------------
// LIMITS (numeric approach with indeterminate-form handling)
// ----------------------------------------------------------------------------

export type LimitSide = 'two-sided' | 'left' | 'right';

export interface LimitResult {
  value: number | null;
  /** e.g. "3", "∞", "-∞", "does not exist", "indeterminate" */
  display: string;
  converged: boolean;
  /** sequence of (h, value) approaches used */
  trace: Array<{ h: number; value: number | null }>;
  note: string;
}

export function computeLimit(
  fn: (x: number) => number | null,
  point: number,
  side: LimitSide = 'two-sided'
): LimitResult {
  const hs = [1e-1, 1e-2, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7, 1e-8];
  const trace: Array<{ h: number; value: number | null }> = [];

  const evalSide = (h: number): number | null => {
    // evaluate slightly away from point; stay finite
    const x = side === 'left' ? point - h : side === 'right' ? point + h : point + h;
    const v = fn(x);
    return v !== null && Number.isFinite(v) ? v : null;
  };

  const seqRight = hs.map((h) => evalSide(h));
  const seqLeft = hs.map((h) => {
    const v = fn(point - h);
    return v !== null && Number.isFinite(v) ? v : null;
  });

  for (let i = 0; i < hs.length; i++) {
    trace.push({ h: hs[i], value: side === 'left' ? seqLeft[i] : seqRight[i] });
  }

  const analyze = (seq: Array<number | null>): { value: number | null; kind: string } => {
    const finite = seq.filter((v): v is number => v !== null);
    if (finite.length === 0) {
      // possibly blowing up
      return { value: null, kind: 'no-finite-samples' };
    }
    const last = finite[finite.length - 1];
    const prev = finite.length >= 2 ? finite[finite.length - 2] : last;
    // divergence to ±∞ : magnitude already huge and not shrinking
    if (Math.abs(last) >= 1e6 && (finite.length < 2 || Math.abs(last) >= Math.abs(prev))) {
      return { value: null, kind: last > 0 ? 'inf' : '-inf' };
    }
    // convergence test on last three
    if (finite.length >= 3) {
      const a = finite[finite.length - 3];
      const b = finite[finite.length - 2];
      const c = finite[finite.length - 1];
      const scale = Math.max(1, Math.abs(a), Math.abs(b), Math.abs(c));
      if (Math.abs(c - b) <= 1e-4 * scale && Math.abs(b - a) <= 1e-3 * scale) {
        return { value: c, kind: 'converged' };
      }
    }
    // oscillation check
    if (finite.length >= 4) {
      const tail = finite.slice(-4);
      const spread = Math.max(...tail) - Math.min(...tail);
      const scale = Math.max(1, ...tail.map(Math.abs));
      if (spread > 0.5 * scale) return { value: null, kind: 'oscillating' };
    }
    return { value: last, kind: 'approx' };
  };

  if (side === 'left') {
    const r = analyze(seqLeft);
    return {
      value: r.value,
      display: formatLimitValue(r),
      converged: r.kind === 'converged',
      trace,
      note: `Left-hand limit as x → ${numToStr(point)}⁻ (${r.kind}).`,
    };
  }
  if (side === 'right') {
    const r = analyze(seqRight);
    return {
      value: r.value,
      display: formatLimitValue(r),
      converged: r.kind === 'converged',
      trace,
      note: `Right-hand limit as x → ${numToStr(point)}⁺ (${r.kind}).`,
    };
  }

  const L = analyze(seqRight);
  const R = analyze(seqLeft);
  const bothFinite = L.value !== null && R.value !== null;
  if (bothFinite) {
    const scale = Math.max(1, Math.abs(L.value!), Math.abs(R.value!));
    if (Math.abs(L.value! - R.value!) <= 1e-3 * scale) {
      const value = 0.5 * (L.value! + R.value!);
      return {
        value,
        display: numToStr(roundSig(value, 10)),
        converged: true,
        trace,
        note: 'Two-sided limit: left & right approaches agree.',
      };
    }
    return {
      value: null,
      display: 'does not exist',
      converged: false,
      trace,
      note: `Left (${formatLimitValue(L)}) ≠ right (${formatLimitValue(R)}); two-sided limit does not exist.`,
    };
  }
  if (L.kind === 'inf' && R.kind === 'inf') {
    return { value: null, display: '∞', converged: false, trace, note: 'Both sides diverge to +∞.' };
  }
  if (L.kind === '-inf' && R.kind === '-inf') {
    return { value: null, display: '-∞', converged: false, trace, note: 'Both sides diverge to -∞.' };
  }
  return {
    value: null,
    display: 'does not exist',
    converged: false,
    trace,
    note: 'Two-sided limit does not exist (sides disagree or are undefined).',
  };
}

function formatLimitValue(r: { value: number | null; kind: string }): string {
  if (r.kind === 'inf') return '∞';
  if (r.kind === '-inf') return '-∞';
  if (r.kind === 'oscillating') return 'oscillating';
  if (r.value === null) return 'does not exist';
  return numToStr(roundSig(r.value, 10));
}

// ----------------------------------------------------------------------------
// ROOT FINDING & CRITICAL POINT ANALYSIS (numeric)
// ----------------------------------------------------------------------------

export function bisectionRoot(
  fn: (x: number) => number | null,
  lo: number,
  hi: number,
  tol = 1e-10,
  maxIter = 200
): number | null {
  let a = lo;
  let b = hi;
  let fa = fn(a);
  let fb = fn(b);
  if (fa === null || fb === null) return null;
  if (fa === 0) return a;
  if (fb === 0) return b;
  if (fa * fb > 0) return null;
  for (let i = 0; i < maxIter; i++) {
    const m = 0.5 * (a + b);
    const fm = fn(m);
    if (fm === null) return null;
    if (fm === 0 || b - a < tol) return m;
    if (fa * fm < 0) {
      b = m;
      fb = fm;
    } else {
      a = m;
      fa = fm;
    }
    void fb;
  }
  return 0.5 * (a + b);
}

export function newtonRoot(
  fn: (x: number) => number | null,
  dfn: ((x: number) => number | null) | null,
  guess: number,
  tol = 1e-12,
  maxIter = 100
): number | null {
  const f = fn;
  const df = dfn ?? ((x: number) => numericDerivativeAt(fn, x, undefined, 1));
  for (let i = 0; i < maxIter; i++) {
    const fx = f(guess);
    const d = df(guess);
    if (fx === null || d === null || !Number.isFinite(d) || Math.abs(d) < 1e-14) return null;
    const next = guess - fx / d;
    if (!Number.isFinite(next)) return null;
    if (Math.abs(next - guess) <= tol * Math.max(1, Math.abs(guess))) return next;
    guess = next;
  }
  return guess;
}

// ----------------------------------------------------------------------------
// DERIVATIVE TABLE + STEP EXPLANATIONS
// ----------------------------------------------------------------------------

export function symbolicDerivative(
  raw: string,
  variable = 'x',
  angleMode: 'DEG' | 'RAD' | 'GRAD' = 'RAD'
): { ok: true; expr: string; node: SymNode; steps: SymStep[] } | { ok: false; error: string } {
  const parsed = parseSymbolic(raw, variable, angleMode);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const steps: SymStep[] = [];
  const collected: DerivStep[] = [];
  const d = differentiate(parsed.node, variable, collected);
  // convert recorded rule usage into readable steps
  const ruleSteps: SymStep[] = collected.map((c) => ({
    title: c.title,
    detail: `Apply to ${renderSym(c.sub)}${c.note ? ` — ${c.note}` : ''}`,
    expressionState: renderSym(c.result),
  }));
  const intro: SymStep = {
    title: 'Parse expression',
    detail: `f(${variable}) = ${renderSym(parsed.node)}; differentiate with respect to ${variable}`,
    expressionState: renderSym(parsed.node),
  };
  const finalStep: SymStep = {
    title: 'Simplify',
    detail: `Combine terms to obtain f'(${variable})`,
    expressionState: renderSym(d),
  };
  return {
    ok: true,
    expr: renderSym(d),
    node: d,
    steps: [intro, ...ruleSteps, finalStep],
  };
}
