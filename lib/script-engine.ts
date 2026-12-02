import { cleanFloat, formatForInput } from './math-engine';

export interface ScriptStep {
  title: string;
  detail: string;
  expressionState?: string;
}

export interface ScriptVariableSnapshot {
  name: string;
  value: string;
}

export interface ScriptRunResult {
  output: string[];
  finalValue: string | null;
  numericValue: number | null;
  variables: ScriptVariableSnapshot[];
  steps: ScriptStep[];
  error: string | null;
}

type Val = number | string | boolean | Val[] | null;

type Stmt =
  | { kind: 'let'; name: string; expr: Expr; line: number }
  | { kind: 'assign'; name: string; op: string; expr: Expr; line: number }
  | { kind: 'fn'; name: string; params: string[]; body: Stmt[]; line: number }
  | { kind: 'return'; expr: Expr | null; line: number }
  | { kind: 'if'; cond: Expr; thenBody: Stmt[]; elseBody: Stmt[]; line: number }
  | { kind: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { kind: 'for'; varName: string; start: Expr; end: Expr; body: Stmt[]; line: number }
  | { kind: 'expr'; expr: Expr; line: number };

type Expr =
  | { kind: 'num'; value: number }
  | { kind: 'str'; value: string }
  | { kind: 'bool'; value: boolean }
  | { kind: 'var'; name: string }
  | { kind: 'array'; items: Expr[] }
  | { kind: 'index'; target: Expr; index: Expr }
  | { kind: 'unary'; op: string; operand: Expr }
  | { kind: 'binary'; op: string; left: Expr; right: Expr }
  | { kind: 'call'; name: string; args: Expr[] };

interface SToken {
  type:
    | 'num'
    | 'str'
    | 'id'
    | 'op'
    | 'lparen'
    | 'rparen'
    | 'lbrace'
    | 'rbrace'
    | 'lbracket'
    | 'rbracket'
    | 'comma'
    | 'semi'
    | 'dotdot';
  value: string;
  line: number;
}

function tokenizeScript(source: string): SToken[] {
  const tokens: SToken[] = [];
  let i = 0;
  let line = 1;

  while (i < source.length) {
    const ch = source[i];
    if (ch === '\n') {
      line++;
      i++;
      continue;
    }
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    // Line comments // or #
    if ((ch === '/' && source[i + 1] === '/') || ch === '#') {
      while (i < source.length && source[i] !== '\n') i++;
      continue;
    }

    // String literals
    if (ch === '"' || ch === "'") {
      const quote = ch;
      i++;
      let str = '';
      while (i < source.length && source[i] !== quote) {
        if (source[i] === '\n') throw new Error(`Line ${line}: Unterminated string literal`);
        if (source[i] === '\\' && i + 1 < source.length) {
          i++;
          str += source[i] === 'n' ? '\n' : source[i];
        } else {
          str += source[i];
        }
        i++;
      }
      if (source[i] !== quote) throw new Error(`Line ${line}: Unterminated string literal`);
      i++;
      tokens.push({ type: 'str', value: str, line });
      continue;
    }

    const two = source.slice(i, i + 2);
    if (two === '..') {
      tokens.push({ type: 'dotdot', value: '..', line });
      i += 2;
      continue;
    }
    if (
      two === '==' ||
      two === '!=' ||
      two === '<=' ||
      two === '>=' ||
      two === '&&' ||
      two === '||' ||
      two === '<<' ||
      two === '>>' ||
      two === '+=' ||
      two === '-=' ||
      two === '*=' ||
      two === '/='
    ) {
      tokens.push({ type: 'op', value: two, line });
      i += 2;
      continue;
    }

    if (ch === '(') { tokens.push({ type: 'lparen', value: ch, line }); i++; continue; }
    if (ch === ')') { tokens.push({ type: 'rparen', value: ch, line }); i++; continue; }
    if (ch === '{') { tokens.push({ type: 'lbrace', value: ch, line }); i++; continue; }
    if (ch === '}') { tokens.push({ type: 'rbrace', value: ch, line }); i++; continue; }
    if (ch === '[') { tokens.push({ type: 'lbracket', value: ch, line }); i++; continue; }
    if (ch === ']') { tokens.push({ type: 'rbracket', value: ch, line }); i++; continue; }
    if (ch === ',') { tokens.push({ type: 'comma', value: ch, line }); i++; continue; }
    if (ch === ';') { tokens.push({ type: 'semi', value: ch, line }); i++; continue; }

    if ('+-*/%^=<>!&|~'.includes(ch)) {
      tokens.push({ type: 'op', value: ch, line });
      i++;
      continue;
    }

    if (/[0-9]/.test(ch)) {
      if (ch === '0' && (source[i + 1] === 'x' || source[i + 1] === 'X')) {
        i += 2;
        let hex = '';
        while (i < source.length && /[0-9a-fA-F_]/.test(source[i])) {
          if (source[i] !== '_') hex += source[i];
          i++;
        }
        if (!hex) throw new Error(`Line ${line}: Invalid hex literal`);
        tokens.push({ type: 'num', value: String(parseInt(hex, 16)), line });
        continue;
      }
      if (ch === '0' && (source[i + 1] === 'b' || source[i + 1] === 'B')) {
        i += 2;
        let bin = '';
        while (i < source.length && /[01_]/.test(source[i])) {
          if (source[i] !== '_') bin += source[i];
          i++;
        }
        if (!bin) throw new Error(`Line ${line}: Invalid binary literal`);
        tokens.push({ type: 'num', value: String(parseInt(bin, 2)), line });
        continue;
      }

      let num = '';
      while (i < source.length && /[0-9._]/.test(source[i])) {
        // Don't consume '..' range operator
        if (source[i] === '.' && source[i + 1] === '.') break;
        if (source[i] !== '_') num += source[i];
        i++;
      }
      const parsed = Number(num);
      if (!Number.isFinite(parsed)) throw new Error(`Line ${line}: Invalid number "${num}"`);
      tokens.push({ type: 'num', value: String(parsed), line });
      continue;
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < source.length && /[a-zA-Z0-9_]/.test(source[i])) {
        id += source[i];
        i++;
      }
      tokens.push({ type: 'id', value: id, line });
      continue;
    }

    throw new Error(`Line ${line}: Unexpected character "${ch}"`);
  }

  return tokens;
}

class ScriptParser {
  private pos = 0;
  constructor(private tokens: SToken[]) {}

  private peek(): SToken | undefined {
    return this.tokens[this.pos];
  }
  private peekOp(): string | null {
    const t = this.peek();
    return t?.type === 'op' ? t.value : null;
  }
  private peekAt(offset: number): SToken | undefined {
    return this.tokens[this.pos + offset];
  }
  private consume(): SToken {
    return this.tokens[this.pos++];
  }
  private skipSemis() {
    while (this.peek()?.type === 'semi') this.consume();
  }

  parseProgram(): Stmt[] {
    const stmts: Stmt[] = [];
    this.skipSemis();
    while (this.pos < this.tokens.length) {
      stmts.push(this.parseStatement());
      this.skipSemis();
    }
    return stmts;
  }

  private parseBlock(): Stmt[] {
    const open = this.peek();
    if (open?.type !== 'lbrace') {
      throw new Error(`Line ${open?.line ?? 1}: Expected "{"`);
    }
    this.consume();
    const stmts: Stmt[] = [];
    this.skipSemis();
    while (this.peek() && this.peek()?.type !== 'rbrace') {
      stmts.push(this.parseStatement());
      this.skipSemis();
    }
    if (this.peek()?.type !== 'rbrace') {
      throw new Error(`Line ${open.line}: Unclosed block "}"`);
    }
    this.consume();
    return stmts;
  }

  private parseStatement(): Stmt {
    const t = this.peek();
    if (!t) throw new Error('Unexpected end of script');

    if (t.type === 'id' && t.value === 'let') {
      this.consume();
      const nameTok = this.peek();
      if (nameTok?.type !== 'id') throw new Error(`Line ${t.line}: Expected variable name after let`);
      this.consume();
      const eq = this.peek();
      if (eq?.type !== 'op' || eq.value !== '=') {
        throw new Error(`Line ${t.line}: Expected "=" in let declaration`);
      }
      this.consume();
      const expr = this.parseExpr();
      return { kind: 'let', name: nameTok.value, expr, line: t.line };
    }

    if (t.type === 'id' && t.value === 'fn') {
      this.consume();
      const nameTok = this.peek();
      if (nameTok?.type !== 'id') throw new Error(`Line ${t.line}: Expected function name`);
      this.consume();
      if (this.peek()?.type !== 'lparen') throw new Error(`Line ${t.line}: Expected "(" after function name`);
      this.consume();
      const params: string[] = [];
      if (this.peek()?.type !== 'rparen') {
        const p0 = this.peek();
        if (p0?.type !== 'id') throw new Error(`Line ${t.line}: Expected parameter name`);
        params.push(this.consume().value);
        while (this.peek()?.type === 'comma') {
          this.consume();
          const pn = this.peek();
          if (pn?.type !== 'id') throw new Error(`Line ${t.line}: Expected parameter name`);
          params.push(this.consume().value);
        }
      }
      if (this.peek()?.type !== 'rparen') throw new Error(`Line ${t.line}: Expected ")"`);
      this.consume();

      if (this.peekOp() === '=') {
        this.consume();
        const expr = this.parseExpr();
        return {
          kind: 'fn',
          name: nameTok.value,
          params,
          body: [{ kind: 'return', expr, line: t.line }],
          line: t.line,
        };
      }
      const body = this.parseBlock();
      return { kind: 'fn', name: nameTok.value, params, body, line: t.line };
    }

    if (t.type === 'id' && t.value === 'return') {
      this.consume();
      if (this.peek()?.type === 'semi' || this.peek()?.type === 'rbrace' || !this.peek()) {
        return { kind: 'return', expr: null, line: t.line };
      }
      return { kind: 'return', expr: this.parseExpr(), line: t.line };
    }

    if (t.type === 'id' && t.value === 'if') {
      this.consume();
      const cond = this.parseExpr();
      const thenBody = this.parseBlock();
      let elseBody: Stmt[] = [];
      const elseTok = this.peek();
      if (elseTok?.type === 'id' && elseTok.value === 'else') {
        this.consume();
        const nestedIf = this.peek();
        if (nestedIf?.type === 'id' && nestedIf.value === 'if') {
          elseBody = [this.parseStatement()];
        } else {
          elseBody = this.parseBlock();
        }
      }
      return { kind: 'if', cond, thenBody, elseBody, line: t.line };
    }

    if (t.type === 'id' && t.value === 'while') {
      this.consume();
      const cond = this.parseExpr();
      const body = this.parseBlock();
      return { kind: 'while', cond, body, line: t.line };
    }

    if (t.type === 'id' && t.value === 'for') {
      this.consume();
      const varTok = this.peek();
      if (varTok?.type !== 'id') throw new Error(`Line ${t.line}: Expected loop variable`);
      this.consume();
      const inTok = this.peek();
      if (inTok?.type !== 'id' || inTok.value !== 'in') {
        throw new Error(`Line ${t.line}: Expected "in" in for loop`);
      }
      this.consume();
      const start = this.parseExpr();
      if (this.peek()?.type !== 'dotdot') {
        throw new Error(`Line ${t.line}: Expected ".." range in for loop (e.g. 1..10)`);
      }
      this.consume();
      const end = this.parseExpr();
      const body = this.parseBlock();
      return { kind: 'for', varName: varTok.value, start, end, body, line: t.line };
    }

    // Assignment: id (= | += | -= | *= | /=) expr
    const next = this.peekAt(1);
    if (
      t.type === 'id' &&
      next?.type === 'op' &&
      (next.value === '=' || next.value === '+=' || next.value === '-=' || next.value === '*=' || next.value === '/=')
    ) {
      this.consume();
      const op = this.consume().value;
      const expr = this.parseExpr();
      return { kind: 'assign', name: t.value, op, expr, line: t.line };
    }

    return { kind: 'expr', expr: this.parseExpr(), line: t.line };
  }

  private parseExpr(): Expr {
    return this.parseLogicalOr();
  }

  private parseLogicalOr(): Expr {
    let left = this.parseLogicalAnd();
    while (this.peekOp() === '||') {
      this.consume();
      left = { kind: 'binary', op: '||', left, right: this.parseLogicalAnd() };
    }
    return left;
  }

  private parseLogicalAnd(): Expr {
    let left = this.parseBitOr();
    while (this.peekOp() === '&&') {
      this.consume();
      left = { kind: 'binary', op: '&&', left, right: this.parseBitOr() };
    }
    return left;
  }

  private parseBitOr(): Expr {
    let left = this.parseBitXor();
    while (this.peekOp() === '|') {
      this.consume();
      left = { kind: 'binary', op: '|', left, right: this.parseBitXor() };
    }
    return left;
  }

  private parseBitXor(): Expr {
    let left = this.parseBitAnd();
    while (this.peekOp() === '^') {
      this.consume();
      left = { kind: 'binary', op: '^', left, right: this.parseBitAnd() };
    }
    return left;
  }

  private parseBitAnd(): Expr {
    let left = this.parseEquality();
    while (this.peekOp() === '&') {
      this.consume();
      left = { kind: 'binary', op: '&', left, right: this.parseEquality() };
    }
    return left;
  }

  private parseEquality(): Expr {
    let left = this.parseComparison();
    let op = this.peekOp();
    while (op === '==' || op === '!=') {
      this.consume();
      left = { kind: 'binary', op, left, right: this.parseComparison() };
      op = this.peekOp();
    }
    return left;
  }

  private parseComparison(): Expr {
    let left = this.parseShift();
    let op = this.peekOp();
    while (op === '<' || op === '<=' || op === '>' || op === '>=') {
      this.consume();
      left = { kind: 'binary', op, left, right: this.parseShift() };
      op = this.peekOp();
    }
    return left;
  }

  private parseShift(): Expr {
    let left = this.parseAddSub();
    let op = this.peekOp();
    while (op === '<<' || op === '>>') {
      this.consume();
      left = { kind: 'binary', op, left, right: this.parseAddSub() };
      op = this.peekOp();
    }
    return left;
  }

  private parseAddSub(): Expr {
    let left = this.parseMulDiv();
    let op = this.peekOp();
    while (op === '+' || op === '-') {
      this.consume();
      left = { kind: 'binary', op, left, right: this.parseMulDiv() };
      op = this.peekOp();
    }
    return left;
  }

  private parseMulDiv(): Expr {
    let left = this.parseUnary();
    let op = this.peekOp();
    while (op === '*' || op === '/' || op === '%') {
      this.consume();
      left = { kind: 'binary', op, left, right: this.parseUnary() };
      op = this.peekOp();
    }
    return left;
  }

  private parseUnary(): Expr {
    const t = this.peek();
    if (
      t?.type === 'op' &&
      (t.value === '-' || t.value === '+' || t.value === '!' || t.value === '~')
    ) {
      this.consume();
      return { kind: 'unary', op: t.value, operand: this.parseUnary() };
    }
    return this.parsePostfix();
  }

  private parsePostfix(): Expr {
    let node = this.parsePrimary();
    while (this.peek()?.type === 'lbracket') {
      this.consume();
      const idx = this.parseExpr();
      if (this.peek()?.type !== 'rbracket') throw new Error('Expected "]"');
      this.consume();
      node = { kind: 'index', target: node, index: idx };
    }
    return node;
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    if (!t) throw new Error('Unexpected end of expression');

    if (t.type === 'num') {
      this.consume();
      return { kind: 'num', value: Number(t.value) };
    }
    if (t.type === 'str') {
      this.consume();
      return { kind: 'str', value: t.value };
    }
    if (t.type === 'lparen') {
      this.consume();
      const inner = this.parseExpr();
      if (this.peek()?.type !== 'rparen') throw new Error(`Line ${t.line}: Missing ")"`);
      this.consume();
      return inner;
    }
    if (t.type === 'lbracket') {
      this.consume();
      const items: Expr[] = [];
      if (this.peek()?.type !== 'rbracket') {
        items.push(this.parseExpr());
        while (this.peek()?.type === 'comma') {
          this.consume();
          items.push(this.parseExpr());
        }
      }
      if (this.peek()?.type !== 'rbracket') throw new Error(`Line ${t.line}: Missing "]"`);
      this.consume();
      return { kind: 'array', items };
    }
    if (t.type === 'id') {
      this.consume();
      if (t.value === 'true') return { kind: 'bool', value: true };
      if (t.value === 'false') return { kind: 'bool', value: false };
      if (this.peek()?.type === 'lparen') {
        this.consume();
        const args: Expr[] = [];
        if (this.peek()?.type !== 'rparen') {
          args.push(this.parseExpr());
          while (this.peek()?.type === 'comma') {
            this.consume();
            args.push(this.parseExpr());
          }
        }
        if (this.peek()?.type !== 'rparen') throw new Error(`Line ${t.line}: Missing ")" in ${t.value}()`);
        this.consume();
        return { kind: 'call', name: t.value, args };
      }
      return { kind: 'var', name: t.value };
    }
    throw new Error(`Line ${t.line}: Unexpected token "${t.value}"`);
  }
}

class ReturnSignal {
  constructor(public value: Val) {}
}

function formatVal(v: Val): string {
  if (v === null) return 'null';
  if (typeof v === 'number') return Number.isFinite(v) ? formatForInput(cleanFloat(v)) : String(v);
  if (typeof v === 'boolean' || typeof v === 'string') return String(v);
  if (Array.isArray(v)) return `[${v.map(formatVal).join(', ')}]`;
  return String(v);
}

function asNum(v: Val, context: string): number {
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  throw new Error(`Expected number in ${context}, got ${typeof v}`);
}

function gcdNum(a: number, b: number): number {
  let x = Math.abs(Math.trunc(a));
  let y = Math.abs(Math.trunc(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

export function runMathScript(source: string): ScriptRunResult {
  const output: string[] = [];
  const steps: ScriptStep[] = [];
  const MAX_TRACE_STEPS = 40;
  const MAX_OPS = 8000;
  let ops = 0;

  const pushTrace = (title: string, detail: string, expressionState?: string) => {
    if (steps.length < MAX_TRACE_STEPS) {
      steps.push({ title, detail, expressionState });
    }
  };

  try {
    const tokens = tokenizeScript(source);
    const stmts = new ScriptParser(tokens).parseProgram();
    if (stmts.length === 0) {
      return {
        output: [],
        finalValue: null,
        numericValue: null,
        variables: [],
        steps: [],
        error: null,
      };
    }

    const globalEnv: Record<string, Val> = {
      pi: Math.PI,
      e: Math.E,
      phi: (1 + Math.sqrt(5)) / 2,
    };
    const userFns: Record<string, { params: string[]; body: Stmt[] }> = {};

    const tick = () => {
      ops++;
      if (ops > MAX_OPS) {
        throw new Error('Execution limit exceeded (check for infinite loops)');
      }
    };

    const resolveVar = (name: string, localEnv: Record<string, Val> | null): Val => {
      if (localEnv && Object.prototype.hasOwnProperty.call(localEnv, name)) {
        return localEnv[name];
      }
      if (Object.prototype.hasOwnProperty.call(globalEnv, name)) {
        return globalEnv[name];
      }
      throw new Error(`Undefined variable "${name}"`);
    };

    const assignVar = (name: string, val: Val, localEnv: Record<string, Val> | null) => {
      if (localEnv && Object.prototype.hasOwnProperty.call(localEnv, name)) {
        localEnv[name] = val;
        return;
      }
      if (Object.prototype.hasOwnProperty.call(globalEnv, name)) {
        globalEnv[name] = val;
        return;
      }
      if (localEnv) {
        localEnv[name] = val;
      } else {
        globalEnv[name] = val;
      }
    };

    const evalExpr = (expr: Expr, localEnv: Record<string, Val> | null): Val => {
      tick();
      switch (expr.kind) {
        case 'num':
          return expr.value;
        case 'str':
          return expr.value;
        case 'bool':
          return expr.value;
        case 'var':
          return resolveVar(expr.name, localEnv);
        case 'array':
          return expr.items.map((item) => evalExpr(item, localEnv));
        case 'index': {
          const target = evalExpr(expr.target, localEnv);
          const idx = Math.trunc(asNum(evalExpr(expr.index, localEnv), 'array index'));
          if (!Array.isArray(target)) throw new Error('Indexing requires an array');
          if (idx < 0 || idx >= target.length) throw new Error(`Array index ${idx} out of bounds`);
          return target[idx];
        }
        case 'unary': {
          const v = evalExpr(expr.operand, localEnv);
          if (expr.op === '-') return -asNum(v, 'unary -');
          if (expr.op === '+') return +asNum(v, 'unary +');
          if (expr.op === '!') return !Boolean(v);
          if (expr.op === '~') return ~Math.trunc(asNum(v, 'bitwise ~'));
          return v;
        }
        case 'binary': {
          if (expr.op === '&&') {
            const l = evalExpr(expr.left, localEnv);
            return Boolean(l) ? Boolean(evalExpr(expr.right, localEnv)) : false;
          }
          if (expr.op === '||') {
            const l = evalExpr(expr.left, localEnv);
            return Boolean(l) ? true : Boolean(evalExpr(expr.right, localEnv));
          }
          const l = evalExpr(expr.left, localEnv);
          const r = evalExpr(expr.right, localEnv);
          if (expr.op === '+' && (typeof l === 'string' || typeof r === 'string')) {
            return formatVal(l) + formatVal(r);
          }
          if (expr.op === '==') return l === r;
          if (expr.op === '!=') return l !== r;

          const ln = asNum(l, expr.op);
          const rn = asNum(r, expr.op);
          switch (expr.op) {
            case '+': return cleanFloat(ln + rn);
            case '-': return cleanFloat(ln - rn);
            case '*': return cleanFloat(ln * rn);
            case '/':
              if (rn === 0) throw new Error('Division by zero');
              return cleanFloat(ln / rn);
            case '%':
              if (rn === 0) throw new Error('Modulo by zero');
              return ln % rn;
            case '<': return ln < rn;
            case '<=': return ln <= rn;
            case '>': return ln > rn;
            case '>=': return ln >= rn;
            case '&': return Math.trunc(ln) & Math.trunc(rn);
            case '|': return Math.trunc(ln) | Math.trunc(rn);
            case '^': return Math.trunc(ln) ^ Math.trunc(rn);
            case '<<': return Math.trunc(ln) << Math.trunc(rn);
            case '>>': return Math.trunc(ln) >> Math.trunc(rn);
            default:
              throw new Error(`Unsupported operator ${expr.op}`);
          }
        }
        case 'call': {
          const args = expr.args.map((a) => evalExpr(a, localEnv));
          const userFn = userFns[expr.name];
          if (userFn) {
            const fnScope: Record<string, Val> = {};
            userFn.params.forEach((p, idx) => {
              fnScope[p] = idx < args.length ? args[idx] : 0;
            });
            try {
              const ret = execBlock(userFn.body, fnScope);
              return ret;
            } catch (sig) {
              if (sig instanceof ReturnSignal) {
                return sig.value;
              }
              throw sig;
            }
          }

          switch (expr.name) {
            case 'print': {
              const line = args.map(formatVal).join(' ');
              output.push(line);
              pushTrace('Console print', line);
              return args.length === 1 ? args[0] : line;
            }
            case 'sin': return cleanFloat(Math.sin(asNum(args[0], 'sin')));
            case 'cos': return cleanFloat(Math.cos(asNum(args[0], 'cos')));
            case 'tan': return cleanFloat(Math.tan(asNum(args[0], 'tan')));
            case 'asin': return cleanFloat(Math.asin(asNum(args[0], 'asin')));
            case 'acos': return cleanFloat(Math.acos(asNum(args[0], 'acos')));
            case 'atan': return cleanFloat(Math.atan(asNum(args[0], 'atan')));
            case 'sqrt': {
              const v = asNum(args[0], 'sqrt');
              if (v < 0) throw new Error('sqrt() domain error');
              return cleanFloat(Math.sqrt(v));
            }
            case 'cbrt': return cleanFloat(Math.cbrt(asNum(args[0], 'cbrt')));
            case 'abs': return Math.abs(asNum(args[0], 'abs'));
            case 'floor': return Math.floor(asNum(args[0], 'floor'));
            case 'ceil': return Math.ceil(asNum(args[0], 'ceil'));
            case 'round': return Math.round(asNum(args[0], 'round'));
            case 'pow': return cleanFloat(Math.pow(asNum(args[0], 'pow'), asNum(args[1], 'pow')));
            case 'exp': return cleanFloat(Math.exp(asNum(args[0], 'exp')));
            case 'ln': return cleanFloat(Math.log(asNum(args[0], 'ln')));
            case 'log10': return cleanFloat(Math.log10(asNum(args[0], 'log10')));
            case 'log2': return cleanFloat(Math.log2(asNum(args[0], 'log2')));
            case 'min': return Math.min(...args.map((a) => asNum(a, 'min')));
            case 'max': return Math.max(...args.map((a) => asNum(a, 'max')));
            case 'gcd': return gcdNum(asNum(args[0], 'gcd'), asNum(args[1], 'gcd'));
            case 'lcm': {
              const a = Math.trunc(asNum(args[0], 'lcm'));
              const b = Math.trunc(asNum(args[1], 'lcm'));
              if (a === 0 || b === 0) return 0;
              return Math.abs((a * b) / gcdNum(a, b));
            }
            case 'hex': return '0x' + (Math.trunc(asNum(args[0], 'hex')) >>> 0).toString(16).toUpperCase();
            case 'bin': return '0b' + (Math.trunc(asNum(args[0], 'bin')) >>> 0).toString(2);
            case 'oct': return '0o' + (Math.trunc(asNum(args[0], 'oct')) >>> 0).toString(8);
            case 'len': {
              if (Array.isArray(args[0]) || typeof args[0] === 'string') return args[0].length;
              throw new Error('len() requires array or string');
            }
            case 'sum': {
              if (!Array.isArray(args[0])) throw new Error('sum() requires an array');
              return cleanFloat(args[0].reduce<number>((acc, x) => acc + asNum(x, 'sum'), 0));
            }
            default:
              throw new Error(`Unknown function "${expr.name}()"`);
          }
        }
      }
    };

    const execStmt = (stmt: Stmt, localEnv: Record<string, Val> | null): Val => {
      tick();
      switch (stmt.kind) {
        case 'let': {
          const val = evalExpr(stmt.expr, localEnv);
          if (localEnv) localEnv[stmt.name] = val;
          else globalEnv[stmt.name] = val;
          pushTrace(`Line ${stmt.line}: Bind ${stmt.name}`, `let ${stmt.name} = ${formatVal(val)}`, formatVal(val));
          return val;
        }
        case 'assign': {
          const rhs = evalExpr(stmt.expr, localEnv);
          let nextVal = rhs;
          if (stmt.op !== '=') {
            const prev = asNum(resolveVar(stmt.name, localEnv), stmt.op);
            const r = asNum(rhs, stmt.op);
            if (stmt.op === '+=') nextVal = cleanFloat(prev + r);
            if (stmt.op === '-=') nextVal = cleanFloat(prev - r);
            if (stmt.op === '*=') nextVal = cleanFloat(prev * r);
            if (stmt.op === '/=') {
              if (r === 0) throw new Error('Division by zero');
              nextVal = cleanFloat(prev / r);
            }
          }
          assignVar(stmt.name, nextVal, localEnv);
          pushTrace(`Line ${stmt.line}: Update ${stmt.name}`, `${stmt.name} ${stmt.op} ...`, formatVal(nextVal));
          return nextVal;
        }
        case 'fn': {
          userFns[stmt.name] = { params: stmt.params, body: stmt.body };
          pushTrace(
            `Line ${stmt.line}: Define fn ${stmt.name}`,
            `Parameters (${stmt.params.join(', ')})`
          );
          return null;
        }
        case 'return': {
          const v = stmt.expr ? evalExpr(stmt.expr, localEnv) : null;
          pushTrace(`Line ${stmt.line}: Return`, formatVal(v), formatVal(v));
          throw new ReturnSignal(v);
        }
        case 'if': {
          const cond = Boolean(evalExpr(stmt.cond, localEnv));
          pushTrace(`Line ${stmt.line}: Branch`, `if condition evaluated to ${cond}`);
          if (cond) return execBlock(stmt.thenBody, localEnv);
          if (stmt.elseBody.length > 0) return execBlock(stmt.elseBody, localEnv);
          return null;
        }
        case 'while': {
          let last: Val = null;
          while (Boolean(evalExpr(stmt.cond, localEnv))) {
            last = execBlock(stmt.body, localEnv);
          }
          return last;
        }
        case 'for': {
          const start = Math.trunc(asNum(evalExpr(stmt.start, localEnv), 'for start'));
          const end = Math.trunc(asNum(evalExpr(stmt.end, localEnv), 'for end'));
          const step = start <= end ? 1 : -1;
          let last: Val = null;
          pushTrace(`Line ${stmt.line}: Loop ${stmt.varName} in ${start}..${end}`, `Iterating from ${start} to ${end}`);
          for (let cur = start; step > 0 ? cur <= end : cur >= end; cur += step) {
            assignVar(stmt.varName, cur, localEnv);
            last = execBlock(stmt.body, localEnv);
          }
          return last;
        }
        case 'expr': {
          return evalExpr(stmt.expr, localEnv);
        }
      }
    };

    const execBlock = (block: Stmt[], localEnv: Record<string, Val> | null): Val => {
      let last: Val = null;
      for (const s of block) {
        last = execStmt(s, localEnv);
      }
      return last;
    };

    const finalRaw = execBlock(stmts, null);
    const reserved = new Set(['pi', 'e', 'phi']);
    const variables: ScriptVariableSnapshot[] = Object.entries(globalEnv)
      .filter(([name]) => !reserved.has(name))
      .map(([name, val]) => ({ name, value: formatVal(val) }));

    return {
      output,
      finalValue: finalRaw !== null ? formatVal(finalRaw) : null,
      numericValue: typeof finalRaw === 'number' && Number.isFinite(finalRaw) ? finalRaw : null,
      variables,
      steps,
      error: null,
    };
  } catch (err) {
    return {
      output,
      finalValue: null,
      numericValue: null,
      variables: [],
      steps,
      error: err instanceof Error ? err.message : 'Script execution error',
    };
  }
}
