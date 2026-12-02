import { approximateFraction, cleanFloat, formatForInput } from './math-engine';

export interface ArithmeticStep {
  label: string;
  detail: string;
  expressionState: string;
}

export interface ArithmeticEvalResult {
  value: number;
  formatted: string;
  fraction: string | null;
  mixedNumber: string | null;
  scientific: string;
  steps: ArithmeticStep[];
}

type ArithNode =
  | { type: 'num'; value: number; text: string }
  | { type: 'unary'; op: '-'; arg: ArithNode }
  | { type: 'group'; arg: ArithNode }
  | { type: 'func'; name: 'sqrt' | 'abs'; arg: ArithNode }
  | { type: 'bin'; op: '+' | '-' | '*' | '/' | '^' | '%'; left: ArithNode; right: ArithNode };

type ArithToken =
  | { type: 'num'; value: number; text: string }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenizeArithmetic(raw: string): ArithToken[] {
  const input = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−|–/g, '-')
    .trim();

  const tokens: ArithToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let hasDot = false;
      while (i < input.length && (/[0-9]/.test(input[i]) || input[i] === '.')) {
        if (input[i] === '.') {
          if (hasDot) throw new Error('Invalid decimal number');
          hasDot = true;
        }
        numStr += input[i];
        i++;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) throw new Error(`Invalid number "${numStr}"`);
      tokens.push({ type: 'num', value: val, text: numStr });
      continue;
    }

    if (/[a-zA-Z]/.test(ch)) {
      let id = '';
      while (i < input.length && /[a-zA-Z]/.test(input[i])) {
        id += input[i];
        i++;
      }
      tokens.push({ type: 'ident', value: id.toLowerCase() });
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

    if ('+-*/^%'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    throw new Error(`Unsupported symbol "${ch}" in arithmetic expression`);
  }

  return tokens;
}

class ArithParser {
  private pos = 0;
  constructor(private readonly tokens: ArithToken[]) {}

  private peek(): ArithToken | undefined {
    return this.tokens[this.pos];
  }

  private consume(): ArithToken {
    return this.tokens[this.pos++];
  }

  parse(): ArithNode {
    if (this.tokens.length === 0) {
      throw new Error('Enter an arithmetic expression');
    }
    const node = this.parseAddSub();
    if (this.pos < this.tokens.length) {
      throw new Error('Unexpected trailing input');
    }
    return node;
  }

  private parseAddSub(): ArithNode {
    let left = this.parseMulDiv();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        this.consume();
        const right = this.parseMulDiv();
        left = { type: 'bin', op: tok.value, left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parseMulDiv(): ArithNode {
    let left = this.parseUnary();
    while (true) {
      const tok = this.peek();
      if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/' || tok.value === '%')) {
        this.consume();
        const right = this.parseUnary();
        left = { type: 'bin', op: tok.value, left, right };
      } else if (tok?.type === 'lparen' || tok?.type === 'ident') {
        const right = this.parseUnary();
        left = { type: 'bin', op: '*', left, right };
      } else {
        break;
      }
    }
    return left;
  }

  private parseUnary(): ArithNode {
    const tok = this.peek();
    if (tok?.type === 'op' && tok.value === '+') {
      this.consume();
      return this.parseUnary();
    }
    if (tok?.type === 'op' && tok.value === '-') {
      this.consume();
      const arg = this.parseUnary();
      if (arg.type === 'num') {
        return { type: 'num', value: -arg.value, text: formatForInput(-arg.value) };
      }
      return { type: 'unary', op: '-', arg };
    }
    return this.parsePower();
  }

  private parsePower(): ArithNode {
    const base = this.parsePrimary();
    const tok = this.peek();
    if (tok?.type === 'op' && tok.value === '^') {
      this.consume();
      const exp = this.parseUnary();
      return { type: 'bin', op: '^', left: base, right: exp };
    }
    return base;
  }

  private parsePrimary(): ArithNode {
    const tok = this.peek();
    if (!tok) throw new Error('Unexpected end of expression');

    if (tok.type === 'num') {
      this.consume();
      return { type: 'num', value: tok.value, text: tok.text };
    }

    if (tok.type === 'ident') {
      this.consume();
      if (tok.value !== 'sqrt' && tok.value !== 'abs') {
        throw new Error(`Unknown function "${tok.value}". Use sqrt(...) or abs(...).`);
      }
      const next = this.peek();
      if (next?.type !== 'lparen') {
        throw new Error(`Expected "(" after ${tok.value}`);
      }
      this.consume();
      const inner = this.parseAddSub();
      const close = this.peek();
      if (close?.type !== 'rparen') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return { type: 'func', name: tok.value, arg: inner };
    }

    if (tok.type === 'lparen') {
      this.consume();
      const inner = this.parseAddSub();
      const close = this.peek();
      if (close?.type !== 'rparen') {
        throw new Error('Missing closing parenthesis');
      }
      this.consume();
      return { type: 'group', arg: inner };
    }

    throw new Error('Unexpected token in arithmetic expression');
  }
}

function renderNode(node: ArithNode, parentPrec = 0): string {
  if (node.type === 'num') {
    return node.value < 0 && parentPrec > 0 ? `(${formatForInput(node.value)})` : formatForInput(node.value);
  }
  if (node.type === 'unary') {
    return `-${renderNode(node.arg, 4)}`;
  }
  if (node.type === 'group') {
    return `(${renderNode(node.arg, 0)})`;
  }
  if (node.type === 'func') {
    return `${node.name}(${renderNode(node.arg, 0)})`;
  }
  const prec =
    node.op === '+' || node.op === '-'
      ? 1
      : node.op === '*' || node.op === '/' || node.op === '%'
      ? 2
      : 3;
  const opSym = node.op === '*' ? ' × ' : node.op === '/' ? ' ÷ ' : node.op === '^' ? '^' : ` ${node.op} `;
  const text = `${renderNode(node.left, prec)}${opSym}${renderNode(node.right, prec + 0.1)}`;
  return prec < parentPrec ? `(${text})` : text;
}

function evalNode(node: ArithNode): number {
  if (node.type === 'num') return node.value;
  if (node.type === 'unary') return -evalNode(node.arg);
  if (node.type === 'group') return evalNode(node.arg);
  if (node.type === 'func') {
    const v = evalNode(node.arg);
    if (node.name === 'sqrt') {
      if (v < 0) throw new Error('Cannot take real square root of a negative number');
      return cleanFloat(Math.sqrt(v));
    }
    return cleanFloat(Math.abs(v));
  }
  const l = evalNode(node.left);
  const r = evalNode(node.right);
  switch (node.op) {
    case '+':
      return cleanFloat(l + r);
    case '-':
      return cleanFloat(l - r);
    case '*':
      return cleanFloat(l * r);
    case '/':
      if (r === 0) throw new Error('Division by zero is undefined');
      return cleanFloat(l / r);
    case '%':
      if (r === 0) throw new Error('Modulo by zero is undefined');
      return cleanFloat(l % r);
    case '^': {
      const res = Math.pow(l, r);
      if (!Number.isFinite(res)) throw new Error('Exponentiation produced an undefined result');
      return cleanFloat(res);
    }
  }
}

function reduceOneStep(node: ArithNode): {
  next: ArithNode;
  changed: boolean;
  label: string;
  detail: string;
} {
  if (node.type === 'num') {
    return { next: node, changed: false, label: '', detail: '' };
  }

  if (node.type === 'group') {
    if (node.arg.type === 'num') {
      return {
        next: node.arg,
        changed: true,
        label: 'Resolve parentheses',
        detail: `(${formatForInput(node.arg.value)}) = ${formatForInput(node.arg.value)}`,
      };
    }
    const inner = reduceOneStep(node.arg);
    if (inner.changed) {
      const nextNode: ArithNode =
        inner.next.type === 'num'
          ? inner.next
          : { type: 'group', arg: inner.next };
      return {
        next: nextNode,
        changed: true,
        label: inner.label,
        detail: inner.detail,
      };
    }
  }

  if (node.type === 'func') {
    if (node.arg.type === 'num') {
      const val = evalNode(node);
      return {
        next: { type: 'num', value: val, text: formatForInput(val) },
        changed: true,
        label: `Evaluate ${node.name}`,
        detail: `${node.name}(${formatForInput(node.arg.value)}) = ${formatForInput(val)}`,
      };
    }
    const inner = reduceOneStep(node.arg);
    if (inner.changed) {
      return {
        next: { type: 'func', name: node.name, arg: inner.next },
        changed: true,
        label: inner.label,
        detail: inner.detail,
      };
    }
  }

  if (node.type === 'unary') {
    if (node.arg.type === 'num') {
      const val = cleanFloat(-node.arg.value);
      return {
        next: { type: 'num', value: val, text: formatForInput(val) },
        changed: true,
        label: 'Apply negation',
        detail: `-(${formatForInput(node.arg.value)}) = ${formatForInput(val)}`,
      };
    }
    const inner = reduceOneStep(node.arg);
    if (inner.changed) {
      return {
        next: { type: 'unary', op: '-', arg: inner.next },
        changed: true,
        label: inner.label,
        detail: inner.detail,
      };
    }
  }

  if (node.type === 'bin') {
    // Reduce left subtree first if non-atomic, or right subtree if non-atomic
    if (node.left.type !== 'num') {
      const lStep = reduceOneStep(node.left);
      if (lStep.changed) {
        return {
          next: { ...node, left: lStep.next },
          changed: true,
          label: lStep.label,
          detail: lStep.detail,
        };
      }
    }
    if (node.right.type !== 'num') {
      const rStep = reduceOneStep(node.right);
      if (rStep.changed) {
        return {
          next: { ...node, right: rStep.next },
          changed: true,
          label: rStep.label,
          detail: rStep.detail,
        };
      }
    }

    if (node.left.type === 'num' && node.right.type === 'num') {
      const val = evalNode(node);
      const opName =
        node.op === '^'
          ? 'Evaluate exponent'
          : node.op === '*'
          ? 'Multiply'
          : node.op === '/'
          ? 'Divide'
          : node.op === '%'
          ? 'Modulo'
          : node.op === '+'
          ? 'Add'
          : 'Subtract';
      const opSym = node.op === '*' ? '×' : node.op === '/' ? '÷' : node.op;
      return {
        next: { type: 'num', value: val, text: formatForInput(val) },
        changed: true,
        label: opName,
        detail: `${formatForInput(node.left.value)} ${opSym} ${formatForInput(node.right.value)} = ${formatForInput(val)}`,
      };
    }
  }

  return { next: node, changed: false, label: '', detail: '' };
}

function toMixedNumber(val: number): string | null {
  const frac = approximateFraction(val);
  if (!frac) return null;
  const [nStr, dStr] = frac.split('/');
  const n = parseInt(nStr, 10);
  const d = parseInt(dStr, 10);
  if (!Number.isFinite(n) || !Number.isFinite(d) || d <= 1) return null;
  if (Math.abs(n) <= d) return null;
  const sign = n < 0 ? '-' : '';
  const absN = Math.abs(n);
  const whole = Math.floor(absN / d);
  const rem = absN % d;
  if (rem === 0) return null;
  return `${sign}${whole} ${rem}/${d}`;
}

export function evaluateArithmeticWithSteps(rawExpr: string): ArithmeticEvalResult {
  const tokens = tokenizeArithmetic(rawExpr);
  const ast = new ArithParser(tokens).parse();
  const value = evalNode(ast);

  const steps: ArithmeticStep[] = [];
  let current = ast;
  steps.push({
    label: 'Original expression',
    detail: 'Apply PEMDAS / BODMAS order of operations',
    expressionState: renderNode(current),
  });

  for (let i = 0; i < 40; i++) {
    const res = reduceOneStep(current);
    if (!res.changed) break;
    current = res.next;
    steps.push({
      label: res.label,
      detail: res.detail,
      expressionState: renderNode(current),
    });
    if (current.type === 'num') break;
  }

  return {
    value,
    formatted: formatForInput(value),
    fraction: approximateFraction(value),
    mixedNumber: toMixedNumber(value),
    scientific: cleanFloat(value).toExponential(6),
    steps,
  };
}

export interface FractionResult {
  num: number;
  den: number;
  simplified: string;
  mixedNumber: string | null;
  decimal: string;
  percentage: string;
  steps: string[];
}

export function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x || 1;
}

export function solveFractionOp(
  n1: number,
  d1: number,
  op: '+' | '-' | '*' | '/',
  n2: number,
  d2: number
): FractionResult {
  if (![n1, d1, n2, d2].every(Number.isInteger)) {
    throw new Error('All numerators and denominators must be integers');
  }
  if (d1 === 0 || d2 === 0) {
    throw new Error('Denominator cannot be zero');
  }

  const steps: string[] = [];
  let rawNum = 0;
  let rawDen = 1;

  if (op === '+' || op === '-') {
    const lcm = Math.abs((d1 * d2) / gcdInt(d1, d2));
    const m1 = lcm / d1;
    const m2 = lcm / d2;
    const adj1 = n1 * m1;
    const adj2 = n2 * m2;
    steps.push(`Common denominator: LCM(${d1}, ${d2}) = ${lcm}`);
    steps.push(`Rewrite: ${adj1}/${lcm} ${op} ${adj2}/${lcm}`);
    rawNum = op === '+' ? adj1 + adj2 : adj1 - adj2;
    rawDen = lcm;
    steps.push(`Combine numerators: ${rawNum}/${rawDen}`);
  } else if (op === '*') {
    rawNum = n1 * n2;
    rawDen = d1 * d2;
    steps.push(`Multiply numerators and denominators: (${n1} × ${n2}) / (${d1} × ${d2}) = ${rawNum}/${rawDen}`);
  } else {
    if (n2 === 0) throw new Error('Cannot divide by a zero fraction');
    rawNum = n1 * d2;
    rawDen = d1 * n2;
    steps.push(`Multiply by reciprocal: (${n1}/${d1}) × (${d2}/${n2}) = ${rawNum}/${rawDen}`);
  }

  if (rawDen < 0) {
    rawNum = -rawNum;
    rawDen = -rawDen;
  }

  const g = gcdInt(rawNum, rawDen);
  const num = rawNum / g;
  const den = rawDen / g;
  if (g > 1) {
    steps.push(`Divide numerator & denominator by GCD = ${g}: ${num}/${den}`);
  }

  const simplified = den === 1 ? `${num}` : `${num}/${den}`;
  let mixedNumber: string | null = null;
  if (den > 1 && Math.abs(num) > den) {
    const sign = num < 0 ? '-' : '';
    const absN = Math.abs(num);
    mixedNumber = `${sign}${Math.floor(absN / den)} ${absN % den}/${den}`;
  }

  const dec = num / den;
  return {
    num,
    den,
    simplified,
    mixedNumber,
    decimal: formatForInput(dec),
    percentage: `${formatForInput(dec * 100)}%`,
    steps,
  };
}

export interface NumberTheoryResult {
  n: number;
  isPrime: boolean;
  factorization: string;
  factorsList: Array<{ prime: number; power: number }>;
  divisors: number[];
  parity: 'Even' | 'Odd';
  gcdWithM?: number;
  lcmWithM?: number;
  euclideanSteps?: string[];
}

export function analyzeInteger(nRaw: number, mRaw?: number | null): NumberTheoryResult {
  if (!Number.isInteger(nRaw) || nRaw < 1 || nRaw > 1_000_000_000) {
    throw new Error('Enter a positive integer between 1 and 1,000,000,000');
  }

  const factorsMap = new Map<number, number>();
  let rem = nRaw;
  for (let p = 2; p * p <= rem; p++) {
    while (rem % p === 0) {
      factorsMap.set(p, (factorsMap.get(p) ?? 0) + 1);
      rem /= p;
    }
  }
  if (rem > 1) {
    factorsMap.set(rem, (factorsMap.get(rem) ?? 0) + 1);
  }

  const factorsList = Array.from(factorsMap.entries()).map(([prime, power]) => ({
    prime,
    power,
  }));

  const supMap: Record<string, string> = {
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  const toSup = (k: number) =>
    String(k)
      .split('')
      .map((c) => supMap[c] ?? c)
      .join('');

  const factorization =
    nRaw === 1
      ? '1 (unit)'
      : factorsList
          .map(({ prime, power }) => (power === 1 ? `${prime}` : `${prime}${toSup(power)}`))
          .join(' × ');

  const isPrime = nRaw > 1 && factorsList.length === 1 && factorsList[0].power === 1;

  // Compute all positive divisors (safe up to 1e9 since loop is O(sqrt(n)) <= 31623)
  const small: number[] = [];
  const large: number[] = [];
  for (let d = 1; d * d <= nRaw; d++) {
    if (nRaw % d === 0) {
      small.push(d);
      if (d !== nRaw / d) large.push(nRaw / d);
    }
  }
  const divisors = [...small, ...large.reverse()];

  let gcdWithM: number | undefined;
  let lcmWithM: number | undefined;
  let euclideanSteps: string[] | undefined;

  if (mRaw !== undefined && mRaw !== null) {
    if (!Number.isInteger(mRaw) || mRaw < 1 || mRaw > 1_000_000_000) {
      throw new Error('Second integer m must be between 1 and 1,000,000,000');
    }
    euclideanSteps = [];
    let a = Math.max(nRaw, mRaw);
    let b = Math.min(nRaw, mRaw);
    while (b !== 0) {
      const q = Math.floor(a / b);
      const r = a % b;
      euclideanSteps.push(`${a} = ${q} × ${b} + ${r}`);
      a = b;
      b = r;
    }
    gcdWithM = a;
    lcmWithM = (nRaw / gcdWithM) * mRaw;
  }

  return {
    n: nRaw,
    isPrime,
    factorization,
    factorsList,
    divisors,
    parity: nRaw % 2 === 0 ? 'Even' : 'Odd',
    gcdWithM,
    lcmWithM,
    euclideanSteps,
  };
}
