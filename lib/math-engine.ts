import type { AngleMode, NotationMode, PhysicalConstant } from './types';

export const PHYSICAL_CONSTANTS: PhysicalConstant[] = [
  {
    symbol: 'π',
    token: 'π',
    name: 'Pi (Archimedes Constant)',
    value: Math.PI,
    unit: 'dimensionless',
    category: 'Mathematical',
  },
  {
    symbol: 'e',
    token: 'e',
    name: "Euler's Number",
    value: Math.E,
    unit: 'dimensionless',
    category: 'Mathematical',
  },
  {
    symbol: 'φ',
    token: 'φ',
    name: 'Golden Ratio',
    value: (1 + Math.sqrt(5)) / 2,
    unit: 'dimensionless',
    category: 'Mathematical',
  },
  {
    symbol: 'c',
    token: 'c',
    name: 'Speed of Light in Vacuum',
    value: 299792458,
    unit: 'm/s',
    category: 'Physics',
  },
  {
    symbol: 'g',
    token: 'g₀',
    name: 'Standard Gravity',
    value: 9.80665,
    unit: 'm/s²',
    category: 'Physics',
  },
  {
    symbol: 'G',
    token: 'G',
    name: 'Newtonian Constant of Gravitation',
    value: 6.6743e-11,
    unit: 'm³·kg⁻¹·s⁻²',
    category: 'Physics',
  },
  {
    symbol: 'h',
    token: 'h',
    name: 'Planck Constant',
    value: 6.62607015e-34,
    unit: 'J·s',
    category: 'Physics',
  },
  {
    symbol: 'Nₐ',
    token: 'NA',
    name: 'Avogadro Constant',
    value: 6.02214076e23,
    unit: 'mol⁻¹',
    category: 'Chemistry',
  },
  {
    symbol: 'kB',
    token: 'kB',
    name: 'Boltzmann Constant',
    value: 1.380649e-23,
    unit: 'J/K',
    category: 'Physics',
  },
  {
    symbol: 'R',
    token: 'R',
    name: 'Molar Gas Constant',
    value: 8.314462618,
    unit: 'J·mol⁻¹·K⁻¹',
    category: 'Chemistry',
  },
];

const CONSTANT_MAP: Record<string, number> = {
  'π': Math.PI,
  pi: Math.PI,
  PI: Math.PI,
  e: Math.E,
  'φ': (1 + Math.sqrt(5)) / 2,
  phi: (1 + Math.sqrt(5)) / 2,
  c: 299792458,
  'g₀': 9.80665,
  G: 6.6743e-11,
  h: 6.62607015e-34,
  NA: 6.02214076e23,
  'Nₐ': 6.02214076e23,
  kB: 1.380649e-23,
  R: 8.314462618,
};

const FUNCTION_NAMES = new Set([
  'sin',
  'cos',
  'tan',
  'csc',
  'sec',
  'cot',
  'asin',
  'acos',
  'atan',
  'atan2',
  'arcsin',
  'arccos',
  'arctan',
  'sinh',
  'cosh',
  'tanh',
  'csch',
  'sech',
  'coth',
  'asinh',
  'acosh',
  'atanh',
  'ln',
  'log',
  'log10',
  'log2',
  'exp',
  'sqrt',
  'cbrt',
  'abs',
  'floor',
  'ceil',
  'round',
  'sign',
  'nPr',
  'nCr',
  'root',
  'logBase',
  'mod',
  'min',
  'max',
  'gcd',
  'lcm',
  'gamma',
  'lgamma',
  'erf',
  'erfc',
  'beta',
  'sinc',
  'hypot',
  'clamp',
  'lerp',
  'deg2rad',
  'rad2deg',
  'normpdf',
  'normcdf',
  'binompmf',
  'fib',
  'isprime',
  'totient',
]);

export interface AdvancedFunctionMeta {
  name: string;
  signature: string;
  insert: string;
  category: 'Special' | 'Probability' | 'Hyperbolic+' | 'Discrete & Util';
  description: string;
}

export const ADVANCED_FUNCTION_CATALOG: AdvancedFunctionMeta[] = [
  { name: 'gamma', signature: 'gamma(x)', insert: 'gamma(', category: 'Special', description: 'Euler Gamma function Γ(x)' },
  { name: 'lgamma', signature: 'lgamma(x)', insert: 'lgamma(', category: 'Special', description: 'Natural log of |Γ(x)|' },
  { name: 'beta', signature: 'beta(a, b)', insert: 'beta(', category: 'Special', description: 'Euler Beta function B(a, b)' },
  { name: 'erf', signature: 'erf(x)', insert: 'erf(', category: 'Special', description: 'Gauss error function' },
  { name: 'erfc', signature: 'erfc(x)', insert: 'erfc(', category: 'Special', description: 'Complementary error function 1 - erf(x)' },
  { name: 'sinc', signature: 'sinc(x)', insert: 'sinc(', category: 'Special', description: 'Cardinal sine sin(x)/x' },
  { name: 'normpdf', signature: 'normpdf(x, μ, σ)', insert: 'normpdf(', category: 'Probability', description: 'Normal distribution PDF' },
  { name: 'normcdf', signature: 'normcdf(x, μ, σ)', insert: 'normcdf(', category: 'Probability', description: 'Normal distribution CDF' },
  { name: 'binompmf', signature: 'binompmf(k, n, p)', insert: 'binompmf(', category: 'Probability', description: 'Binomial probability P(X=k)' },
  { name: 'nPr', signature: 'nPr(n, r)', insert: 'nPr(', category: 'Probability', description: 'Permutations n! / (n-r)!' },
  { name: 'nCr', signature: 'nCr(n, r)', insert: 'nCr(', category: 'Probability', description: 'Combinations n! / (r!(n-r)!)' },
  { name: 'sech', signature: 'sech(x)', insert: 'sech(', category: 'Hyperbolic+', description: 'Hyperbolic secant 1/cosh(x)' },
  { name: 'csch', signature: 'csch(x)', insert: 'csch(', category: 'Hyperbolic+', description: 'Hyperbolic cosecant 1/sinh(x)' },
  { name: 'coth', signature: 'coth(x)', insert: 'coth(', category: 'Hyperbolic+', description: 'Hyperbolic cotangent cosh(x)/sinh(x)' },
  { name: 'atan2', signature: 'atan2(y, x)', insert: 'atan2(', category: 'Hyperbolic+', description: 'Two-argument quadrant arctangent' },
  { name: 'hypot', signature: 'hypot(a, b, ...)', insert: 'hypot(', category: 'Hyperbolic+', description: 'Euclidean norm √(a² + b² + ...)' },
  { name: 'fib', signature: 'fib(n)', insert: 'fib(', category: 'Discrete & Util', description: 'nth Fibonacci number' },
  { name: 'isprime', signature: 'isprime(n)', insert: 'isprime(', category: 'Discrete & Util', description: 'Primality test (1 if prime, 0 otherwise)' },
  { name: 'totient', signature: 'totient(n)', insert: 'totient(', category: 'Discrete & Util', description: "Euler's totient φ(n)" },
  { name: 'gcd', signature: 'gcd(a, b)', insert: 'gcd(', category: 'Discrete & Util', description: 'Greatest common divisor' },
  { name: 'lcm', signature: 'lcm(a, b)', insert: 'lcm(', category: 'Discrete & Util', description: 'Least common multiple' },
  { name: 'clamp', signature: 'clamp(x, min, max)', insert: 'clamp(', category: 'Discrete & Util', description: 'Clamp x to [min, max]' },
  { name: 'lerp', signature: 'lerp(a, b, t)', insert: 'lerp(', category: 'Discrete & Util', description: 'Linear interpolation a + (b - a)t' },
];

type Token =
  | { type: 'number'; value: number }
  | { type: 'const'; name: string; value: number }
  | { type: 'var'; name: string }
  | { type: 'func'; name: string }
  | { type: 'op'; value: string }
  | { type: 'postfix'; value: string }
  | { type: 'prefix'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

export class MathEvalError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'MathEvalError';
  }
}

export function cleanFloat(val: number): number {
  if (!Number.isFinite(val)) return val;
  if (Math.abs(val) < 1e-13) return 0;
  // Round to 14 significant digits to eliminate IEEE-754 binary artifacts like 0.1+0.2
  const rounded = Number(val.toPrecision(14));
  if (Math.abs(rounded) < 1e-13) return 0;
  return rounded;
}

function toRadians(val: number, angleMode: AngleMode): number {
  if (angleMode === 'DEG') return (val * Math.PI) / 180;
  if (angleMode === 'GRAD') return (val * Math.PI) / 200;
  return val;
}

function fromRadians(rad: number, angleMode: AngleMode): number {
  if (angleMode === 'DEG') return (rad * 180) / Math.PI;
  if (angleMode === 'GRAD') return (rad * 200) / Math.PI;
  return rad;
}

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new MathEvalError('Factorial requires integer ≥ 0');
  }
  if (n > 170) {
    throw new MathEvalError('Overflow: n! for n > 170');
  }
  let res = 1;
  for (let i = 2; i <= n; i++) {
    res *= i;
  }
  return res;
}

function gcdTwo(a: number, b: number): number {
  if (!Number.isInteger(a) || !Number.isInteger(b)) {
    throw new MathEvalError('gcd requires integers');
  }
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

const LANCZOS_COEFFS = [
  0.99999999999980993,
  676.5203681218851,
  -1259.1392167224028,
  771.32342877765313,
  -176.61502916214059,
  12.507343278686905,
  -0.13857109526572012,
  9.9843695780195716e-6,
  1.5056327351493116e-7,
];

function gammaFn(z: number): number {
  if (z <= 0 && Number.isInteger(z)) {
    throw new MathEvalError('Domain error: gamma(x) pole at non-positive integer');
  }
  if (z < 0.5) {
    return Math.PI / (Math.sin(Math.PI * z) * gammaFn(1 - z));
  }
  const shifted = z - 1;
  let x = LANCZOS_COEFFS[0];
  for (let i = 1; i < LANCZOS_COEFFS.length; i++) {
    x += LANCZOS_COEFFS[i] / (shifted + i);
  }
  const t = shifted + 7 + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, shifted + 0.5) * Math.exp(-t) * x;
}

function lgammaFn(z: number): number {
  if (z <= 0 && Number.isInteger(z)) {
    throw new MathEvalError('Domain error: lgamma(x) pole at non-positive integer');
  }
  if (z < 0.5) {
    const g = gammaFn(z);
    return Math.log(Math.abs(g));
  }
  const shifted = z - 1;
  let x = LANCZOS_COEFFS[0];
  for (let i = 1; i < LANCZOS_COEFFS.length; i++) {
    x += LANCZOS_COEFFS[i] / (shifted + i);
  }
  const t = shifted + 7 + 0.5;
  return 0.5 * Math.log(2 * Math.PI) + (shifted + 0.5) * Math.log(t) - t + Math.log(x);
}

function erfFn(x: number): number {
  if (x === 0) return 0;
  const sign = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  if (ax > 6) return sign;
  if (ax <= 3.5) {
    let sum = ax;
    let term = ax;
    const x2 = ax * ax;
    for (let k = 1; k <= 45; k++) {
      term *= (-x2) / k;
      sum += term / (2 * k + 1);
      if (Math.abs(term) < 1e-16) break;
    }
    return sign * (2 / Math.sqrt(Math.PI)) * sum;
  }
  // Asymptotic continued fraction for erfc(|x|)
  let cf = ax + 24 * 0.5 / ax;
  for (let n = 23; n >= 1; n--) {
    cf = ax + (n * 0.5) / cf;
  }
  const erfcVal = (Math.exp(-ax * ax) / Math.sqrt(Math.PI)) * (1 / cf);
  return sign * (1 - erfcVal);
}

function fibFn(n: number): number {
  if (!Number.isInteger(n) || n < 0) {
    throw new MathEvalError('fib(n) requires integer n ≥ 0');
  }
  if (n > 78) throw new MathEvalError('fib(n) precision limit at n > 78');
  let a = 0;
  let b = 1;
  for (let i = 0; i < n; i++) {
    const next = a + b;
    a = b;
    b = next;
  }
  return a;
}

function isPrimeFn(n: number): number {
  if (!Number.isInteger(n) || n < 2) return 0;
  if (n === 2 || n === 3) return 1;
  if (n % 2 === 0 || n % 3 === 0) return 0;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return 0;
  }
  return 1;
}

function totientFn(n: number): number {
  if (!Number.isInteger(n) || n < 1) {
    throw new MathEvalError('totient(n) requires integer n ≥ 1');
  }
  let result = n;
  let rem = n;
  for (let p = 2; p * p <= rem; p++) {
    if (rem % p === 0) {
      while (rem % p === 0) rem /= p;
      result -= result / p;
    }
  }
  if (rem > 1) result -= result / rem;
  return result;
}

function balanceParentheses(expr: string): string {
  let open = 0;
  for (const ch of expr) {
    if (ch === '(') open++;
    else if (ch === ')') open--;
    if (open < 0) {
      throw new MathEvalError('Unexpected closing parenthesis');
    }
  }
  return expr + ')'.repeat(open);
}

function tokenize(
  rawInput: string,
  ansValue: number,
  allowedVars?: Set<string>
): Token[] {
  const input = rawInput
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/–/g, '-')
    .trim();

  const tokens: Token[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];

    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number literal (including scientific notation like 1.5e-4 or 3E8)
    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let hasDot = false;
      while (i < input.length && /[0-9.]/.test(input[i])) {
        if (input[i] === '.') {
          if (hasDot) throw new MathEvalError('Invalid decimal number');
          hasDot = true;
        }
        numStr += input[i];
        i++;
      }
      if (numStr === '.') throw new MathEvalError('Invalid number "."');

      // Check scientific exponent (e or E followed by optional +/- and digits)
      if (
        i < input.length &&
        (input[i] === 'e' || input[i] === 'E') &&
        ((i + 1 < input.length && /[0-9]/.test(input[i + 1])) ||
          (i + 2 < input.length &&
            (input[i + 1] === '+' || input[i + 1] === '-') &&
            /[0-9]/.test(input[i + 2])))
      ) {
        numStr += input[i];
        i++;
        if (input[i] === '+' || input[i] === '-') {
          numStr += input[i];
          i++;
        }
        while (i < input.length && /[0-9]/.test(input[i])) {
          numStr += input[i];
          i++;
        }
      }

      const parsed = Number(numStr);
      if (Number.isNaN(parsed)) throw new MathEvalError(`Invalid number "${numStr}"`);
      tokens.push({ type: 'number', value: parsed });
      continue;
    }

    // Square root symbol prefix
    if (ch === '√') {
      tokens.push({ type: 'prefix', value: '√' });
      i++;
      continue;
    }

    // Postfix superscripts and factorial/percent
    if (ch === '!' || ch === '%' || ch === '²' || ch === '³') {
      tokens.push({ type: 'postfix', value: ch });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    if (ch === ',') {
      tokens.push({ type: 'comma' });
      i++;
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '*' || ch === '/' || ch === '^') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    // Special constant single chars or subscripted tokens
    if (ch === 'π' || ch === 'φ') {
      tokens.push({ type: 'const', name: ch, value: CONSTANT_MAP[ch] });
      i++;
      continue;
    }

    // Identifier (function, constant, ANS, mod)
    if (/[a-zA-Z_₀ₐ]/.test(ch)) {
      let ident = '';
      while (i < input.length && /[a-zA-Z0-9_₀ₐ]/.test(input[i])) {
        ident += input[i];
        i++;
      }

      if (ident === 'ANS' || ident === 'ans' || ident === 'Ans') {
        tokens.push({ type: 'const', name: 'ANS', value: ansValue });
        continue;
      }

      if (ident === 'mod' && input[i] !== '(') {
        tokens.push({ type: 'op', value: 'mod' });
        continue;
      }

      if (FUNCTION_NAMES.has(ident)) {
        tokens.push({ type: 'func', name: ident });
        continue;
      }

      // Case-insensitive lookup for common functions
      const lower = ident.toLowerCase();
      if (FUNCTION_NAMES.has(lower)) {
        tokens.push({ type: 'func', name: lower });
        continue;
      }
      if (lower === 'npr') {
        tokens.push({ type: 'func', name: 'nPr' });
        continue;
      }
      if (lower === 'ncr') {
        tokens.push({ type: 'func', name: 'nCr' });
        continue;
      }
      if (lower === 'logbase') {
        tokens.push({ type: 'func', name: 'logBase' });
        continue;
      }

      if (allowedVars?.has(ident)) {
        tokens.push({ type: 'var', name: ident });
        continue;
      }

      if (Object.prototype.hasOwnProperty.call(CONSTANT_MAP, ident)) {
        tokens.push({ type: 'const', name: ident, value: CONSTANT_MAP[ident] });
        continue;
      }

      throw new MathEvalError(`Unknown symbol "${ident}"`);
    }

    throw new MathEvalError(`Unexpected character "${ch}"`);
  }

  // Insert implicit multiplication tokens
  const expanded: Token[] = [];
  for (let idx = 0; idx < tokens.length; idx++) {
    const cur = tokens[idx];
    if (idx > 0) {
      const prev = tokens[idx - 1];
      const prevEndsValue =
        prev.type === 'number' ||
        prev.type === 'const' ||
        prev.type === 'var' ||
        prev.type === 'rparen' ||
        prev.type === 'postfix';
      const curStartsValue =
        cur.type === 'number' ||
        cur.type === 'const' ||
        cur.type === 'var' ||
        cur.type === 'func' ||
        cur.type === 'prefix' ||
        cur.type === 'lparen';

      if (prevEndsValue && curStartsValue) {
        expanded.push({ type: 'op', value: '*' });
      }
    }
    expanded.push(cur);
  }

  return expanded;
}

class Parser {
  private pos = 0;
  constructor(
    private tokens: Token[],
    private angleMode: AngleMode,
    private variables: Record<string, number> = {}
  ) {}

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }

  private consume(): Token {
    return this.tokens[this.pos++];
  }

  parse(): number {
    if (this.tokens.length === 0) {
      throw new MathEvalError('Empty expression');
    }
    const result = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new MathEvalError('Unexpected token in expression');
    }
    return cleanFloat(result);
  }

  private parseAddSub(): number {
    let left = this.parseMulDiv();
    while (true) {
      const t = this.peek();
      if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
        this.consume();
        const right = this.parseMulDiv();
        left = t.value === '+' ? left + right : left - right;
      } else {
        break;
      }
    }
    return left;
  }

  private parseMulDiv(): number {
    let left = this.parseUnary();
    while (true) {
      const t = this.peek();
      if (t?.type === 'op' && (t.value === '*' || t.value === '/' || t.value === 'mod')) {
        this.consume();
        const right = this.parseUnary();
        if (t.value === '*') {
          left = left * right;
        } else if (t.value === '/') {
          if (right === 0) throw new MathEvalError('Cannot divide by zero');
          left = left / right;
        } else {
          if (right === 0) throw new MathEvalError('Modulo by zero');
          left = left % right;
        }
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): number {
    const t = this.peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      this.consume();
      const val = this.parseUnary();
      return t.value === '-' ? -val : val;
    }
    if (t?.type === 'prefix' && t.value === '√') {
      this.consume();
      const val = this.parseUnary();
      if (val < 0) throw new MathEvalError('Domain error: √ of negative');
      return Math.sqrt(val);
    }
    return this.parsePower();
  }

  private parsePower(): number {
    const base = this.parsePostfix();
    const t = this.peek();
    if (t?.type === 'op' && t.value === '^') {
      this.consume();
      const exp = this.parseUnary(); // Right-associative power
      const res = Math.pow(base, exp);
      if (Number.isNaN(res)) throw new MathEvalError('Domain error in exponentiation');
      return res;
    }
    return base;
  }

  private parsePostfix(): number {
    let val = this.parsePrimary();
    while (true) {
      const t = this.peek();
      if (t?.type === 'postfix') {
        this.consume();
        if (t.value === '!') {
          val = factorial(val);
        } else if (t.value === '%') {
          val = val / 100;
        } else if (t.value === '²') {
          val = val * val;
        } else if (t.value === '³') {
          val = val * val * val;
        }
      } else {
        break;
      }
    }
    return val;
  }

  private parsePrimary(): number {
    const t = this.peek();
    if (!t) {
      throw new MathEvalError('Unexpected end of expression');
    }

    if (t.type === 'number') {
      this.consume();
      return t.value;
    }

    if (t.type === 'const') {
      this.consume();
      return t.value;
    }

    if (t.type === 'var') {
      this.consume();
      if (Object.prototype.hasOwnProperty.call(this.variables, t.name)) {
        return this.variables[t.name];
      }
      throw new MathEvalError(`Undefined variable "${t.name}"`);
    }

    if (t.type === 'lparen') {
      this.consume();
      const val = this.parseAddSub();
      const close = this.peek();
      if (close?.type !== 'rparen') {
        throw new MathEvalError('Missing closing parenthesis');
      }
      this.consume();
      return val;
    }

    if (t.type === 'func') {
      this.consume();
      const next = this.peek();
      if (next?.type !== 'lparen') {
        // Support shorthand e.g. sin 30 -> sin(30) when followed by unary/number
        const singleArg = this.parseUnary();
        return this.evalFunc(t.name, [singleArg]);
      }
      this.consume(); // consume '('
      const args: number[] = [];
      if (this.peek()?.type !== 'rparen') {
        args.push(this.parseAddSub());
        while (this.peek()?.type === 'comma') {
          this.consume();
          args.push(this.parseAddSub());
        }
      }
      if (this.peek()?.type !== 'rparen') {
        throw new MathEvalError(`Missing ")" for ${t.name}`);
      }
      this.consume();
      return this.evalFunc(t.name, args);
    }

    throw new MathEvalError('Unexpected syntax in expression');
  }

  private evalFunc(name: string, args: number[]): number {
    const expect = (n: number) => {
      if (args.length !== n) {
        throw new MathEvalError(`${name}() expects ${n} argument${n === 1 ? '' : 's'}`);
      }
    };

    switch (name) {
      case 'sin': {
        expect(1);
        return cleanFloat(Math.sin(toRadians(args[0], this.angleMode)));
      }
      case 'cos': {
        expect(1);
        return cleanFloat(Math.cos(toRadians(args[0], this.angleMode)));
      }
      case 'tan': {
        expect(1);
        const rad = toRadians(args[0], this.angleMode);
        if (Math.abs(Math.cos(rad)) < 1e-12) {
          throw new MathEvalError('Undefined (tan asymptote)');
        }
        return cleanFloat(Math.tan(rad));
      }
      case 'csc': {
        expect(1);
        const rad = toRadians(args[0], this.angleMode);
        const s = Math.sin(rad);
        if (Math.abs(s) < 1e-12) throw new MathEvalError('Undefined (csc asymptote)');
        return cleanFloat(1 / s);
      }
      case 'sec': {
        expect(1);
        const rad = toRadians(args[0], this.angleMode);
        const c = Math.cos(rad);
        if (Math.abs(c) < 1e-12) throw new MathEvalError('Undefined (sec asymptote)');
        return cleanFloat(1 / c);
      }
      case 'cot': {
        expect(1);
        const rad = toRadians(args[0], this.angleMode);
        const s = Math.sin(rad);
        if (Math.abs(s) < 1e-12) throw new MathEvalError('Undefined (cot asymptote)');
        return cleanFloat(Math.cos(rad) / s);
      }
      case 'asin':
      case 'arcsin': {
        expect(1);
        if (args[0] < -1 || args[0] > 1) throw new MathEvalError('Domain error: |x| > 1');
        return cleanFloat(fromRadians(Math.asin(args[0]), this.angleMode));
      }
      case 'acos':
      case 'arccos': {
        expect(1);
        if (args[0] < -1 || args[0] > 1) throw new MathEvalError('Domain error: |x| > 1');
        return cleanFloat(fromRadians(Math.acos(args[0]), this.angleMode));
      }
      case 'atan':
      case 'arctan': {
        expect(1);
        return cleanFloat(fromRadians(Math.atan(args[0]), this.angleMode));
      }
      case 'sinh': {
        expect(1);
        return cleanFloat(Math.sinh(args[0]));
      }
      case 'cosh': {
        expect(1);
        return cleanFloat(Math.cosh(args[0]));
      }
      case 'tanh': {
        expect(1);
        return cleanFloat(Math.tanh(args[0]));
      }
      case 'asinh': {
        expect(1);
        return cleanFloat(Math.asinh(args[0]));
      }
      case 'acosh': {
        expect(1);
        if (args[0] < 1) throw new MathEvalError('Domain error: acosh(x) requires x ≥ 1');
        return cleanFloat(Math.acosh(args[0]));
      }
      case 'atanh': {
        expect(1);
        if (args[0] <= -1 || args[0] >= 1) {
          throw new MathEvalError('Domain error: atanh(x) requires |x| < 1');
        }
        return cleanFloat(Math.atanh(args[0]));
      }
      case 'ln': {
        expect(1);
        if (args[0] <= 0) throw new MathEvalError('Domain error: ln(x) requires x > 0');
        return cleanFloat(Math.log(args[0]));
      }
      case 'log':
      case 'log10': {
        expect(1);
        if (args[0] <= 0) throw new MathEvalError('Domain error: log(x) requires x > 0');
        return cleanFloat(Math.log10(args[0]));
      }
      case 'log2': {
        expect(1);
        if (args[0] <= 0) throw new MathEvalError('Domain error: log₂(x) requires x > 0');
        return cleanFloat(Math.log2(args[0]));
      }
      case 'logBase': {
        expect(2);
        const [x, base] = args;
        if (x <= 0 || base <= 0 || base === 1) {
          throw new MathEvalError('Domain error in logBase(x, base)');
        }
        return cleanFloat(Math.log(x) / Math.log(base));
      }
      case 'exp': {
        expect(1);
        return cleanFloat(Math.exp(args[0]));
      }
      case 'sqrt': {
        expect(1);
        if (args[0] < 0) throw new MathEvalError('Domain error: √ of negative');
        return cleanFloat(Math.sqrt(args[0]));
      }
      case 'cbrt': {
        expect(1);
        return cleanFloat(Math.cbrt(args[0]));
      }
      case 'root': {
        expect(2);
        const [x, n] = args;
        if (n === 0) throw new MathEvalError('0th root is undefined');
        if (x < 0 && (!Number.isInteger(n) || n % 2 === 0)) {
          throw new MathEvalError('Domain error: even root of negative');
        }
        const res = x < 0 ? -Math.pow(-x, 1 / n) : Math.pow(x, 1 / n);
        return cleanFloat(res);
      }
      case 'abs': {
        expect(1);
        return Math.abs(args[0]);
      }
      case 'floor': {
        expect(1);
        return Math.floor(args[0]);
      }
      case 'ceil': {
        expect(1);
        return Math.ceil(args[0]);
      }
      case 'round': {
        expect(1);
        return Math.round(args[0]);
      }
      case 'sign': {
        expect(1);
        return Math.sign(args[0]);
      }
      case 'nPr': {
        expect(2);
        const [n, r] = args;
        if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
          throw new MathEvalError('nPr requires integers 0 ≤ r ≤ n');
        }
        return cleanFloat(factorial(n) / factorial(n - r));
      }
      case 'nCr': {
        expect(2);
        const [n, r] = args;
        if (!Number.isInteger(n) || !Number.isInteger(r) || n < 0 || r < 0 || r > n) {
          throw new MathEvalError('nCr requires integers 0 ≤ r ≤ n');
        }
        return cleanFloat(factorial(n) / (factorial(r) * factorial(n - r)));
      }
      case 'mod': {
        expect(2);
        if (args[1] === 0) throw new MathEvalError('Modulo by zero');
        return cleanFloat(args[0] % args[1]);
      }
      case 'min': {
        if (args.length < 1) throw new MathEvalError('min() requires ≥ 1 argument');
        return Math.min(...args);
      }
      case 'max': {
        if (args.length < 1) throw new MathEvalError('max() requires ≥ 1 argument');
        return Math.max(...args);
      }
      case 'gcd': {
        expect(2);
        return gcdTwo(args[0], args[1]);
      }
      case 'lcm': {
        expect(2);
        const [a, b] = args;
        if (!Number.isInteger(a) || !Number.isInteger(b)) {
          throw new MathEvalError('lcm requires integers');
        }
        if (a === 0 || b === 0) return 0;
        return Math.abs((a * b) / gcdTwo(a, b));
      }
      case 'atan2': {
        expect(2);
        return cleanFloat(fromRadians(Math.atan2(args[0], args[1]), this.angleMode));
      }
      case 'csch': {
        expect(1);
        const s = Math.sinh(args[0]);
        if (Math.abs(s) < 1e-14) throw new MathEvalError('Undefined (csch asymptote at 0)');
        return cleanFloat(1 / s);
      }
      case 'sech': {
        expect(1);
        return cleanFloat(1 / Math.cosh(args[0]));
      }
      case 'coth': {
        expect(1);
        const s = Math.sinh(args[0]);
        if (Math.abs(s) < 1e-14) throw new MathEvalError('Undefined (coth asymptote at 0)');
        return cleanFloat(Math.cosh(args[0]) / s);
      }
      case 'gamma': {
        expect(1);
        const res = gammaFn(args[0]);
        if (!Number.isFinite(res)) throw new MathEvalError('Overflow in gamma(x)');
        return cleanFloat(res);
      }
      case 'lgamma': {
        expect(1);
        return cleanFloat(lgammaFn(args[0]));
      }
      case 'beta': {
        expect(2);
        const [a, b] = args;
        const res = Math.exp(lgammaFn(a) + lgammaFn(b) - lgammaFn(a + b));
        if (!Number.isFinite(res)) throw new MathEvalError('Overflow in beta(a, b)');
        return cleanFloat(res);
      }
      case 'erf': {
        expect(1);
        return cleanFloat(erfFn(args[0]));
      }
      case 'erfc': {
        expect(1);
        return cleanFloat(1 - erfFn(args[0]));
      }
      case 'sinc': {
        expect(1);
        if (Math.abs(args[0]) < 1e-12) return 1;
        return cleanFloat(Math.sin(args[0]) / args[0]);
      }
      case 'hypot': {
        if (args.length < 1) throw new MathEvalError('hypot() requires ≥ 1 argument');
        return cleanFloat(Math.hypot(...args));
      }
      case 'clamp': {
        expect(3);
        const [x, lo, hi] = args;
        return Math.min(Math.max(x, Math.min(lo, hi)), Math.max(lo, hi));
      }
      case 'lerp': {
        expect(3);
        const [a, b, t] = args;
        return cleanFloat(a + (b - a) * t);
      }
      case 'deg2rad': {
        expect(1);
        return cleanFloat((args[0] * Math.PI) / 180);
      }
      case 'rad2deg': {
        expect(1);
        return cleanFloat((args[0] * 180) / Math.PI);
      }
      case 'normpdf': {
        if (args.length !== 1 && args.length !== 3) {
          throw new MathEvalError('normpdf expects normpdf(x) or normpdf(x, μ, σ)');
        }
        const x = args[0];
        const mu = args.length === 3 ? args[1] : 0;
        const sigma = args.length === 3 ? args[2] : 1;
        if (sigma <= 0) throw new MathEvalError('Standard deviation σ must be > 0');
        const z = (x - mu) / sigma;
        return cleanFloat(Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI)));
      }
      case 'normcdf': {
        if (args.length !== 1 && args.length !== 3) {
          throw new MathEvalError('normcdf expects normcdf(x) or normcdf(x, μ, σ)');
        }
        const x = args[0];
        const mu = args.length === 3 ? args[1] : 0;
        const sigma = args.length === 3 ? args[2] : 1;
        if (sigma <= 0) throw new MathEvalError('Standard deviation σ must be > 0');
        const z = (x - mu) / (sigma * Math.SQRT2);
        return cleanFloat(0.5 * (1 + erfFn(z)));
      }
      case 'binompmf': {
        expect(3);
        const [k, n, p] = args;
        if (!Number.isInteger(k) || !Number.isInteger(n) || n < 0 || k < 0 || k > n) {
          throw new MathEvalError('binompmf(k, n, p) requires integers 0 ≤ k ≤ n');
        }
        if (p < 0 || p > 1) throw new MathEvalError('Probability p must be in [0, 1]');
        const comb = factorial(n) / (factorial(k) * factorial(n - k));
        return cleanFloat(comb * Math.pow(p, k) * Math.pow(1 - p, n - k));
      }
      case 'fib': {
        expect(1);
        return fibFn(args[0]);
      }
      case 'isprime': {
        expect(1);
        return isPrimeFn(args[0]);
      }
      case 'totient': {
        expect(1);
        return totientFn(args[0]);
      }
      default:
        throw new MathEvalError(`Unknown function "${name}"`);
    }
  }
}

export function evaluateExpression(
  expression: string,
  angleMode: AngleMode,
  ansValue = 0,
  variables?: Record<string, number>
): { value: number; normalizedExpression: string } {
  const balanced = balanceParentheses(expression.trim());
  const allowedVars = variables ? new Set(Object.keys(variables)) : undefined;
  const tokens = tokenize(balanced, ansValue, allowedVars);
  const parser = new Parser(tokens, angleMode, variables ?? {});
  const value = parser.parse();
  if (!Number.isFinite(value)) {
    throw new MathEvalError('Result exceeds numeric precision');
  }
  return { value, normalizedExpression: balanced };
}

export interface ExpressionStep {
  title: string;
  detail: string;
  expressionState: string;
}

type SciNode =
  | { type: 'num'; value: number }
  | { type: 'const'; name: string; value: number }
  | { type: 'group'; arg: SciNode }
  | { type: 'unary'; op: '+' | '-'; arg: SciNode }
  | { type: 'prefix'; op: '√'; arg: SciNode }
  | { type: 'postfix'; op: '!' | '%' | '²' | '³'; arg: SciNode }
  | { type: 'bin'; op: '+' | '-' | '*' | '/' | 'mod' | '^'; left: SciNode; right: SciNode }
  | { type: 'func'; name: string; args: SciNode[] };

class SciAstParser {
  private pos = 0;
  constructor(private tokens: Token[]) {}

  private peek(): Token | undefined {
    return this.tokens[this.pos];
  }
  private consume(): Token {
    return this.tokens[this.pos++];
  }

  parse(): SciNode {
    if (this.tokens.length === 0) throw new MathEvalError('Empty expression');
    const node = this.parseAddSub();
    if (this.pos < this.tokens.length) throw new MathEvalError('Unexpected token in expression');
    return node;
  }

  private parseAddSub(): SciNode {
    let left = this.parseMulDiv();
    while (true) {
      const t = this.peek();
      if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
        this.consume();
        left = { type: 'bin', op: t.value, left, right: this.parseMulDiv() };
      } else break;
    }
    return left;
  }

  private parseMulDiv(): SciNode {
    let left = this.parseUnary();
    while (true) {
      const t = this.peek();
      if (t?.type === 'op' && (t.value === '*' || t.value === '/' || t.value === 'mod')) {
        this.consume();
        left = { type: 'bin', op: t.value, left, right: this.parseUnary() };
      } else break;
    }
    return left;
  }

  private parseUnary(): SciNode {
    const t = this.peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-')) {
      this.consume();
      const arg = this.parseUnary();
      if (t.value === '+') return arg;
      if (arg.type === 'num') return { type: 'num', value: cleanFloat(-arg.value) };
      return { type: 'unary', op: '-', arg };
    }
    if (t?.type === 'prefix' && t.value === '√') {
      this.consume();
      return { type: 'prefix', op: '√', arg: this.parseUnary() };
    }
    return this.parsePower();
  }

  private parsePower(): SciNode {
    const base = this.parsePostfix();
    const t = this.peek();
    if (t?.type === 'op' && t.value === '^') {
      this.consume();
      return { type: 'bin', op: '^', left: base, right: this.parseUnary() };
    }
    return base;
  }

  private parsePostfix(): SciNode {
    let node = this.parsePrimary();
    while (true) {
      const t = this.peek();
      if (t?.type === 'postfix') {
        this.consume();
        node = { type: 'postfix', op: t.value as '!' | '%' | '²' | '³', arg: node };
      } else break;
    }
    return node;
  }

  private parsePrimary(): SciNode {
    const t = this.peek();
    if (!t) throw new MathEvalError('Unexpected end of expression');
    if (t.type === 'number') {
      this.consume();
      return { type: 'num', value: t.value };
    }
    if (t.type === 'const') {
      this.consume();
      return { type: 'const', name: t.name, value: t.value };
    }
    if (t.type === 'lparen') {
      this.consume();
      const inner = this.parseAddSub();
      if (this.peek()?.type !== 'rparen') throw new MathEvalError('Missing closing parenthesis');
      this.consume();
      return { type: 'group', arg: inner };
    }
    if (t.type === 'func') {
      this.consume();
      if (this.peek()?.type !== 'lparen') {
        return { type: 'func', name: t.name, args: [this.parseUnary()] };
      }
      this.consume();
      const args: SciNode[] = [];
      if (this.peek()?.type !== 'rparen') {
        args.push(this.parseAddSub());
        while (this.peek()?.type === 'comma') {
          this.consume();
          args.push(this.parseAddSub());
        }
      }
      if (this.peek()?.type !== 'rparen') throw new MathEvalError(`Missing ")" for ${t.name}`);
      this.consume();
      return { type: 'func', name: t.name, args };
    }
    throw new MathEvalError('Unexpected syntax in expression');
  }
}

function formatSciNum(v: number): string {
  const c = cleanFloat(v);
  if (!Number.isFinite(c)) return 'Undefined';
  return Number(c.toPrecision(10)).toString();
}

function renderSciNode(node: SciNode, parentPrec = 0): string {
  switch (node.type) {
    case 'num': {
      const s = formatSciNum(node.value);
      return node.value < 0 && parentPrec > 0 ? `(${s})` : s;
    }
    case 'const':
      return node.name;
    case 'group':
      return `(${renderSciNode(node.arg, 0)})`;
    case 'unary':
      return `-${renderSciNode(node.arg, 4)}`;
    case 'prefix':
      return `√${renderSciNode(node.arg, 4)}`;
    case 'postfix':
      return `${renderSciNode(node.arg, 5)}${node.op}`;
    case 'func':
      return `${node.name}(${node.args.map((a) => renderSciNode(a, 0)).join(', ')})`;
    case 'bin': {
      const prec =
        node.op === '+' || node.op === '-'
          ? 1
          : node.op === '*' || node.op === '/' || node.op === 'mod'
          ? 2
          : 3;
      const opLabel =
        node.op === '*'
          ? ' × '
          : node.op === '/'
          ? ' ÷ '
          : node.op === '^'
          ? '^'
          : ` ${node.op} `;
      const str = `${renderSciNode(node.left, prec)}${opLabel}${renderSciNode(node.right, prec + 0.1)}`;
      return prec < parentPrec ? `(${str})` : str;
    }
  }
}

function reduceSciNodeOnce(
  node: SciNode,
  angleMode: AngleMode
): { next: SciNode; changed: boolean; title: string; detail: string } {
  if (node.type === 'num') {
    return { next: node, changed: false, title: '', detail: '' };
  }
  if (node.type === 'const') {
    return {
      next: { type: 'num', value: node.value },
      changed: true,
      title: `Substitute constant ${node.name}`,
      detail: `${node.name} ≈ ${formatSciNum(node.value)}`,
    };
  }
  if (node.type === 'group') {
    if (node.arg.type === 'num') {
      return {
        next: node.arg,
        changed: true,
        title: 'Simplify parentheses',
        detail: `(${formatSciNum(node.arg.value)}) = ${formatSciNum(node.arg.value)}`,
      };
    }
    const inner = reduceSciNodeOnce(node.arg, angleMode);
    if (inner.changed) {
      return {
        next: inner.next.type === 'num' ? inner.next : { type: 'group', arg: inner.next },
        changed: true,
        title: inner.title,
        detail: inner.detail,
      };
    }
  }
  if (node.type === 'unary') {
    if (node.arg.type === 'num') {
      const v = cleanFloat(-node.arg.value);
      return {
        next: { type: 'num', value: v },
        changed: true,
        title: 'Apply negation',
        detail: `-(${formatSciNum(node.arg.value)}) = ${formatSciNum(v)}`,
      };
    }
    const inner = reduceSciNodeOnce(node.arg, angleMode);
    if (inner.changed) {
      return { next: { ...node, arg: inner.next }, changed: true, title: inner.title, detail: inner.detail };
    }
  }
  if (node.type === 'prefix') {
    if (node.arg.type === 'num') {
      if (node.arg.value < 0) throw new MathEvalError('Domain error: √ of negative');
      const v = cleanFloat(Math.sqrt(node.arg.value));
      return {
        next: { type: 'num', value: v },
        changed: true,
        title: 'Evaluate square root',
        detail: `√(${formatSciNum(node.arg.value)}) = ${formatSciNum(v)}`,
      };
    }
    const inner = reduceSciNodeOnce(node.arg, angleMode);
    if (inner.changed) {
      return { next: { ...node, arg: inner.next }, changed: true, title: inner.title, detail: inner.detail };
    }
  }
  if (node.type === 'postfix') {
    if (node.arg.type === 'num') {
      const a = node.arg.value;
      const v =
        node.op === '!'
          ? factorial(a)
          : node.op === '%'
          ? cleanFloat(a / 100)
          : node.op === '²'
          ? cleanFloat(a * a)
          : cleanFloat(a * a * a);
      const labelMap = {
        '!': 'Evaluate factorial',
        '%': 'Convert percentage',
        '²': 'Square value',
        '³': 'Cube value',
      };
      return {
        next: { type: 'num', value: v },
        changed: true,
        title: labelMap[node.op],
        detail: `${formatSciNum(a)}${node.op} = ${formatSciNum(v)}`,
      };
    }
    const inner = reduceSciNodeOnce(node.arg, angleMode);
    if (inner.changed) {
      return { next: { ...node, arg: inner.next }, changed: true, title: inner.title, detail: inner.detail };
    }
  }
  if (node.type === 'func') {
    for (let i = 0; i < node.args.length; i++) {
      if (node.args[i].type !== 'num') {
        const inner = reduceSciNodeOnce(node.args[i], angleMode);
        if (inner.changed) {
          const nextArgs = node.args.map((a, idx) => (idx === i ? inner.next : a));
          return {
            next: { type: 'func', name: node.name, args: nextArgs },
            changed: true,
            title: inner.title,
            detail: inner.detail,
          };
        }
      }
    }
    const numArgs = node.args.map((a) => (a as { type: 'num'; value: number }).value);
    const fakeTokens: Token[] = [{ type: 'func', name: node.name }, { type: 'lparen' }];
    numArgs.forEach((val, idx) => {
      if (idx > 0) fakeTokens.push({ type: 'comma' });
      fakeTokens.push({ type: 'number', value: val });
    });
    fakeTokens.push({ type: 'rparen' });
    const v = new Parser(fakeTokens, angleMode).parse();
    return {
      next: { type: 'num', value: v },
      changed: true,
      title: `Evaluate ${node.name}()`,
      detail: `${node.name}(${numArgs.map(formatSciNum).join(', ')}) = ${formatSciNum(v)}`,
    };
  }
  if (node.type === 'bin') {
    if (node.left.type !== 'num') {
      const lStep = reduceSciNodeOnce(node.left, angleMode);
      if (lStep.changed) {
        return {
          next: { ...node, left: lStep.next },
          changed: true,
          title: lStep.title,
          detail: lStep.detail,
        };
      }
    }
    if (node.right.type !== 'num') {
      const rStep = reduceSciNodeOnce(node.right, angleMode);
      if (rStep.changed) {
        return {
          next: { ...node, right: rStep.next },
          changed: true,
          title: rStep.title,
          detail: rStep.detail,
        };
      }
    }
    if (node.left.type === 'num' && node.right.type === 'num') {
      const l = node.left.value;
      const r = node.right.value;
      let v = 0;
      let title = '';
      switch (node.op) {
        case '+':
          v = cleanFloat(l + r);
          title = 'Add';
          break;
        case '-':
          v = cleanFloat(l - r);
          title = 'Subtract';
          break;
        case '*':
          v = cleanFloat(l * r);
          title = 'Multiply';
          break;
        case '/':
          if (r === 0) throw new MathEvalError('Cannot divide by zero');
          v = cleanFloat(l / r);
          title = 'Divide';
          break;
        case 'mod':
          if (r === 0) throw new MathEvalError('Modulo by zero');
          v = cleanFloat(l % r);
          title = 'Modulo';
          break;
        case '^':
          v = cleanFloat(Math.pow(l, r));
          if (!Number.isFinite(v)) throw new MathEvalError('Domain error in exponentiation');
          title = 'Evaluate exponent';
          break;
      }
      const sym = node.op === '*' ? '×' : node.op === '/' ? '÷' : node.op;
      return {
        next: { type: 'num', value: v },
        changed: true,
        title,
        detail: `${formatSciNum(l)} ${sym} ${formatSciNum(r)} = ${formatSciNum(v)}`,
      };
    }
  }
  return { next: node, changed: false, title: '', detail: '' };
}

export function evaluateExpressionWithSteps(
  expression: string,
  angleMode: AngleMode,
  ansValue = 0
): { value: number; normalizedExpression: string; steps: ExpressionStep[] } {
  const { value, normalizedExpression } = evaluateExpression(
    expression,
    angleMode,
    ansValue
  );
  const tokens = tokenize(normalizedExpression, ansValue);
  let ast = new SciAstParser(tokens).parse();

  const steps: ExpressionStep[] = [
    {
      title: 'Original expression',
      detail: `Angle mode: ${angleMode}`,
      expressionState: renderSciNode(ast),
    },
  ];

  for (let i = 0; i < 48; i++) {
    if (ast.type === 'num') break;
    const step = reduceSciNodeOnce(ast, angleMode);
    if (!step.changed) break;
    ast = step.next;
    steps.push({
      title: step.title,
      detail: step.detail,
      expressionState: renderSciNode(ast),
    });
  }

  return { value, normalizedExpression, steps };
}

export function compileFunctionExpression(
  expression: string,
  angleMode: AngleMode,
  ansValue = 0
): {
  evaluateAt: (x: number) => number | null;
  error: string | null;
} {
  const trimmed = expression.trim();
  if (!trimmed) {
    return { evaluateAt: () => null, error: 'Empty expression' };
  }
  try {
    const balanced = balanceParentheses(trimmed);
    const tokens = tokenize(balanced, ansValue, new Set(['x', 'X']));
    // Validate syntax once at x = 1 (or catch syntax errors vs domain errors)
    const testParser = new Parser(tokens, angleMode, { x: 1, X: 1 });
    try {
      testParser.parse();
    } catch (err) {
      // Domain errors at x=1 (e.g. sqrt(-1) or 1/(x-1)) are fine; syntax errors are not
      if (
        err instanceof MathEvalError &&
        !err.message.startsWith('Domain error') &&
        !err.message.startsWith('Cannot divide') &&
        !err.message.startsWith('Undefined (')
      ) {
        return { evaluateAt: () => null, error: err.message };
      }
    }
    return {
      error: null,
      evaluateAt: (x: number) => {
        try {
          const parser = new Parser(tokens, angleMode, { x, X: x });
          const y = parser.parse();
          return Number.isFinite(y) ? y : null;
        } catch {
          return null;
        }
      },
    };
  } catch (err) {
    return {
      evaluateAt: () => null,
      error: err instanceof MathEvalError ? err.message : 'Invalid expression',
    };
  }
}

export function tryPreviewExpression(
  expression: string,
  angleMode: AngleMode,
  ansValue = 0
): number | null {
  if (!expression.trim()) return null;
  try {
    const { value } = evaluateExpression(expression, angleMode, ansValue);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function formatNumber(val: number, notation: NotationMode): string {
  if (!Number.isFinite(val)) return 'Undefined';
  const cleaned = cleanFloat(val);
  if (cleaned === 0) return '0';

  const abs = Math.abs(cleaned);

  if (notation === 'SCI') {
    const expStr = cleaned.toExponential(8);
    const [mantissa, expPart] = expStr.split('e');
    const trimmedMantissa = mantissa.replace(/\.?0+$/, '');
    const expNum = parseInt(expPart, 10);
    return `${trimmedMantissa}e${expNum >= 0 ? '+' : ''}${expNum}`;
  }

  if (notation === 'ENG') {
    const exp3 = Math.floor(Math.log10(abs) / 3) * 3;
    const scaled = cleanFloat(cleaned / Math.pow(10, exp3));
    const mantissa = Number(scaled.toPrecision(10)).toString();
    return exp3 === 0 ? mantissa : `${mantissa}e${exp3 >= 0 ? '+' : ''}${exp3}`;
  }

  // DEC notation: switch to clean scientific only if very large or very tiny
  if (abs >= 1e12 || (abs > 0 && abs < 1e-8)) {
    const expStr = cleaned.toExponential(8);
    const [mantissa, expPart] = expStr.split('e');
    const trimmedMantissa = mantissa.replace(/\.?0+$/, '');
    const expNum = parseInt(expPart, 10);
    return `${trimmedMantissa}e${expNum >= 0 ? '+' : ''}${expNum}`;
  }

  // Format with comma grouping for integer part while preserving exact decimal digits
  const str = Number(cleaned.toPrecision(12)).toString();
  if (str.includes('e') || str.includes('E')) return str;
  const [intPart, decPart] = str.split('.');
  const isNeg = intPart.startsWith('-');
  const digits = isNeg ? intPart.slice(1) : intPart;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNeg ? '-' : ''}${grouped}${decPart ? '.' + decPart : ''}`;
}

export function formatForInput(val: number): string {
  const cleaned = cleanFloat(val);
  if (!Number.isFinite(cleaned)) return '0';
  return Number(cleaned.toPrecision(12)).toString();
}

export function approximateFraction(val: number): string | null {
  if (!Number.isFinite(val) || Number.isInteger(val) || Math.abs(val) > 10000) {
    return null;
  }
  const sign = val < 0 ? -1 : 1;
  const x = Math.abs(val);
  const tolerance = 1e-10;
  let h1 = 1;
  let h2 = 0;
  let k1 = 0;
  let k2 = 1;
  let b = x;

  for (let iter = 0; iter < 24; iter++) {
    const a = Math.floor(b);
    const auxH = h1;
    h1 = a * h1 + h2;
    h2 = auxH;
    const auxK = k1;
    k1 = a * k1 + k2;
    k2 = auxK;
    if (k1 > 1000) return null;
    if (Math.abs(x - h1 / k1) < x * tolerance + 1e-12) {
      if (k1 <= 1) return null;
      return `${sign < 0 ? '-' : ''}${h1}/${k1}`;
    }
    const frac = b - a;
    if (frac < 1e-12) break;
    b = 1 / frac;
  }
  return null;
}
