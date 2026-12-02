export type WordWidth = 8 | 16 | 32 | 64;
export type RadixBase = 16 | 10 | 8 | 2;

export interface ProgrammerStep {
  title: string;
  detail: string;
  expressionState?: string;
}

export interface ProgrammerEvaluation {
  unsignedBig: bigint;
  signedBig: bigint;
  displayValue: bigint;
  wordWidth: WordWidth;
  signed: boolean;
  hex: string;
  dec: string;
  oct: string;
  bin: string;
  binGrouped: string;
  bits: number[]; // MSB -> LSB (length = wordWidth)
  popcount: number;
  asciiPreview: string;
  steps: ProgrammerStep[];
}

const BIG_ZERO = BigInt(0);
const BIG_ONE = BigInt(1);
const BIG_BYTE_MASK = BigInt(0xff);

export function getWordMask(width: WordWidth): bigint {
  return (BIG_ONE << BigInt(width)) - BIG_ONE;
}

export function maskUnsigned(value: bigint, width: WordWidth): bigint {
  return value & getWordMask(width);
}

export function toSignedBig(unsigned: bigint, width: WordWidth): bigint {
  const masked = maskUnsigned(unsigned, width);
  const signBit = BIG_ONE << BigInt(width - 1);
  if ((masked & signBit) !== BIG_ZERO) {
    return masked - (BIG_ONE << BigInt(width));
  }
  return masked;
}

export function groupBits(binStr: string, groupSize = 4): string {
  const paddedLen = Math.ceil(binStr.length / groupSize) * groupSize;
  const padded = binStr.padStart(paddedLen, '0');
  const groups: string[] = [];
  for (let i = 0; i < padded.length; i += groupSize) {
    groups.push(padded.slice(i, i + groupSize));
  }
  return groups.join(' ');
}

export function formatHexGrouped(unsigned: bigint, width: WordWidth): string {
  const hexDigits = width / 4;
  const raw = maskUnsigned(unsigned, width).toString(16).toUpperCase().padStart(hexDigits, '0');
  const chunks: string[] = [];
  for (let i = 0; i < raw.length; i += 4) {
    chunks.push(raw.slice(i, i + 4));
  }
  return chunks.join(' ');
}

export function formatProgrammerFormats(
  rawVal: bigint,
  width: WordWidth,
  signed: boolean
): Omit<ProgrammerEvaluation, 'steps'> {
  const unsignedBig = maskUnsigned(rawVal, width);
  const signedBig = toSignedBig(unsignedBig, width);
  const displayValue = signed ? signedBig : unsignedBig;

  const hex = unsignedBig.toString(16).toUpperCase();
  const dec = displayValue.toString(10);
  const oct = unsignedBig.toString(8);
  const binRaw = unsignedBig.toString(2).padStart(width, '0');
  const binTrimmed = unsignedBig.toString(2);

  const bits: number[] = [];
  let popcount = 0;
  for (let i = width - 1; i >= 0; i--) {
    const bit = Number((unsignedBig >> BigInt(i)) & BIG_ONE);
    bits.push(bit);
    if (bit === 1) popcount++;
  }

  // Extract printable ASCII bytes from MSB to LSB
  const byteCount = width / 8;
  const asciiChars: string[] = [];
  for (let b = byteCount - 1; b >= 0; b--) {
    const byteVal = Number((unsignedBig >> BigInt(b * 8)) & BIG_BYTE_MASK);
    if (byteVal >= 32 && byteVal <= 126) {
      asciiChars.push(String.fromCharCode(byteVal));
    } else if (byteVal !== 0) {
      asciiChars.push('·');
    }
  }

  return {
    unsignedBig,
    signedBig,
    displayValue,
    wordWidth: width,
    signed,
    hex,
    dec,
    oct,
    bin: binTrimmed,
    binGrouped: groupBits(binRaw, 4),
    bits,
    popcount,
    asciiPreview: asciiChars.length > 0 ? asciiChars.join('') : '—',
  };
}

type PToken =
  | { type: 'num'; value: bigint; raw: string }
  | { type: 'id'; value: string }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' }
  | { type: 'comma' };

function tokenizeProgrammer(input: string, defaultRadix: RadixBase): PToken[] {
  const tokens: PToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Two-char operators
    const two = input.slice(i, i + 2);
    const three = input.slice(i, i + 3);
    if (three === '>>>') {
      tokens.push({ type: 'op', value: '>>>' });
      i += 3;
      continue;
    }
    if (two === '<<' || two === '>>' || two === '**') {
      tokens.push({ type: 'op', value: two });
      i += 2;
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

    if ('+-*/%&|^~'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    // Prefixed literals 0x, 0b, 0o
    if (ch === '0' && (input[i + 1] === 'x' || input[i + 1] === 'X')) {
      i += 2;
      let digits = '';
      while (i < input.length && /[0-9a-fA-F_]/.test(input[i])) {
        if (input[i] !== '_') digits += input[i];
        i++;
      }
      if (!digits) throw new Error('Invalid hexadecimal literal 0x');
      tokens.push({ type: 'num', value: BigInt('0x' + digits), raw: '0x' + digits.toUpperCase() });
      continue;
    }
    if (ch === '0' && (input[i + 1] === 'b' || input[i + 1] === 'B')) {
      i += 2;
      let digits = '';
      while (i < input.length && /[01_]/.test(input[i])) {
        if (input[i] !== '_') digits += input[i];
        i++;
      }
      if (!digits) throw new Error('Invalid binary literal 0b');
      tokens.push({ type: 'num', value: BigInt('0b' + digits), raw: '0b' + digits });
      continue;
    }
    if (ch === '0' && (input[i + 1] === 'o' || input[i + 1] === 'O')) {
      i += 2;
      let digits = '';
      while (i < input.length && /[0-7_]/.test(input[i])) {
        if (input[i] !== '_') digits += input[i];
        i++;
      }
      if (!digits) throw new Error('Invalid octal literal 0o');
      tokens.push({ type: 'num', value: BigInt('0o' + digits), raw: '0o' + digits });
      continue;
    }

    // Alphanumeric tokens: either hex digits (when defaultRadix === 16) or function/keyword/number
    if (/[0-9a-fA-F]/.test(ch)) {
      let word = '';
      while (i < input.length && /[0-9a-zA-Z_]/.test(input[i])) {
        if (input[i] !== '_') word += input[i];
        i++;
      }
      const upper = word.toUpperCase();
      // Keyword operators
      if (upper === 'AND') {
        tokens.push({ type: 'op', value: '&' });
        continue;
      }
      if (upper === 'OR') {
        tokens.push({ type: 'op', value: '|' });
        continue;
      }
      if (upper === 'XOR') {
        tokens.push({ type: 'op', value: '^' });
        continue;
      }
      if (upper === 'NOT') {
        tokens.push({ type: 'op', value: '~' });
        continue;
      }
      if (upper === 'SHL') {
        tokens.push({ type: 'op', value: '<<' });
        continue;
      }
      if (upper === 'SHR') {
        tokens.push({ type: 'op', value: '>>' });
        continue;
      }
      if (upper === 'MOD') {
        tokens.push({ type: 'op', value: '%' });
        continue;
      }

      // Check if followed by '(' -> function name
      if (input[i] === '(') {
        tokens.push({ type: 'id', value: word.toLowerCase() });
        continue;
      }

      if (defaultRadix === 16 && /^[0-9a-fA-F]+$/.test(word)) {
        tokens.push({ type: 'num', value: BigInt('0x' + word), raw: word.toUpperCase() });
        continue;
      }
      if (defaultRadix === 10 && /^[0-9]+$/.test(word)) {
        tokens.push({ type: 'num', value: BigInt(word), raw: word });
        continue;
      }
      if (defaultRadix === 8 && /^[0-7]+$/.test(word)) {
        tokens.push({ type: 'num', value: BigInt('0o' + word), raw: word });
        continue;
      }
      if (defaultRadix === 2 && /^[01]+$/.test(word)) {
        tokens.push({ type: 'num', value: BigInt('0b' + word), raw: word });
        continue;
      }
      // Fallback: if purely decimal digits even in binary/octal mode? No, better validate base!
      throw new Error(`Invalid token "${word}" for base-${defaultRadix} input`);
    }

    if (/[a-zA-Z_]/.test(ch)) {
      let word = '';
      while (i < input.length && /[0-9a-zA-Z_]/.test(input[i])) {
        word += input[i];
        i++;
      }
      const upper = word.toUpperCase();
      if (upper === 'AND') {
        tokens.push({ type: 'op', value: '&' });
      } else if (upper === 'OR') {
        tokens.push({ type: 'op', value: '|' });
      } else if (upper === 'XOR') {
        tokens.push({ type: 'op', value: '^' });
      } else if (upper === 'NOT') {
        tokens.push({ type: 'op', value: '~' });
      } else if (upper === 'SHL') {
        tokens.push({ type: 'op', value: '<<' });
      } else if (upper === 'SHR') {
        tokens.push({ type: 'op', value: '>>' });
      } else if (upper === 'MOD') {
        tokens.push({ type: 'op', value: '%' });
      } else {
        tokens.push({ type: 'id', value: word.toLowerCase() });
      }
      continue;
    }

    throw new Error(`Unexpected character "${ch}"`);
  }

  return tokens;
}

class ProgrammerParser {
  private pos = 0;
  public steps: ProgrammerStep[] = [];

  constructor(
    private tokens: PToken[],
    private width: WordWidth,
    private signed: boolean
  ) {}

  private peek(): PToken | undefined {
    return this.tokens[this.pos];
  }

  private peekOp(): string | null {
    const t = this.peek();
    return t?.type === 'op' ? t.value : null;
  }

  private consume(): PToken {
    return this.tokens[this.pos++];
  }

  private norm(v: bigint): bigint {
    const u = maskUnsigned(v, this.width);
    return this.signed ? toSignedBig(u, this.width) : u;
  }

  private fmt(v: bigint): string {
    const u = maskUnsigned(v, this.width);
    const val = this.signed ? toSignedBig(u, this.width) : u;
    return `${val.toString(10)} (0x${u.toString(16).toUpperCase()})`;
  }

  parse(): bigint {
    if (this.tokens.length === 0) throw new Error('Enter a programmer expression');
    const res = this.parseBitOr();
    if (this.pos < this.tokens.length) {
      throw new Error('Unexpected trailing token in expression');
    }
    return maskUnsigned(res, this.width);
  }

  private parseBitOr(): bigint {
    let left = this.parseBitXor();
    while (this.peekOp() === '|') {
      this.consume();
      const right = this.parseBitXor();
      const res = this.norm(left | right);
      this.steps.push({
        title: 'Bitwise OR (|)',
        detail: `${this.fmt(left)} | ${this.fmt(right)}`,
        expressionState: this.fmt(res),
      });
      left = res;
    }
    return left;
  }

  private parseBitXor(): bigint {
    let left = this.parseBitAnd();
    while (this.peekOp() === '^') {
      this.consume();
      const right = this.parseBitAnd();
      const res = this.norm(left ^ right);
      this.steps.push({
        title: 'Bitwise XOR (^)',
        detail: `${this.fmt(left)} ^ ${this.fmt(right)}`,
        expressionState: this.fmt(res),
      });
      left = res;
    }
    return left;
  }

  private parseBitAnd(): bigint {
    let left = this.parseShift();
    while (this.peekOp() === '&') {
      this.consume();
      const right = this.parseShift();
      const res = this.norm(left & right);
      this.steps.push({
        title: 'Bitwise AND (&)',
        detail: `${this.fmt(left)} & ${this.fmt(right)}`,
        expressionState: this.fmt(res),
      });
      left = res;
    }
    return left;
  }

  private parseShift(): bigint {
    let left = this.parseAddSub();
    let opVal = this.peekOp();
    while (opVal === '<<' || opVal === '>>' || opVal === '>>>') {
      this.consume();
      const right = this.parseAddSub();
      const shiftAmt = right < BIG_ZERO ? BIG_ZERO : right % BigInt(this.width);
      let res: bigint;
      if (opVal === '<<') {
        res = this.norm(maskUnsigned(left, this.width) << shiftAmt);
      } else if (opVal === '>>>') {
        res = this.norm(maskUnsigned(left, this.width) >> shiftAmt);
      } else {
        const base = this.signed
          ? toSignedBig(maskUnsigned(left, this.width), this.width)
          : maskUnsigned(left, this.width);
        res = this.norm(base >> shiftAmt);
      }
      this.steps.push({
        title:
          opVal === '<<'
            ? 'Bitwise Left Shift (<<)'
            : opVal === '>>>'
            ? 'Logical Right Shift (>>>)'
            : 'Arithmetic Right Shift (>>)',
        detail: `${this.fmt(left)} ${opVal} ${shiftAmt.toString()}`,
        expressionState: this.fmt(res),
      });
      left = res;
      opVal = this.peekOp();
    }
    return left;
  }

  private parseAddSub(): bigint {
    let left = this.parseMulDiv();
    let opVal = this.peekOp();
    while (opVal === '+' || opVal === '-') {
      this.consume();
      const right = this.parseMulDiv();
      const res = this.norm(opVal === '+' ? left + right : left - right);
      this.steps.push({
        title: opVal === '+' ? 'Integer Addition' : 'Integer Subtraction',
        detail: `${this.fmt(left)} ${opVal} ${this.fmt(right)}`,
        expressionState: this.fmt(res),
      });
      left = res;
      opVal = this.peekOp();
    }
    return left;
  }

  private parseMulDiv(): bigint {
    let left = this.parseUnary();
    let opVal = this.peekOp();
    while (opVal === '*' || opVal === '/' || opVal === '%') {
      this.consume();
      const right = this.parseUnary();
      if ((opVal === '/' || opVal === '%') && right === BIG_ZERO) {
        throw new Error('Cannot divide by zero');
      }
      let res: bigint;
      if (opVal === '*') res = this.norm(left * right);
      else if (opVal === '/') res = this.norm(left / right);
      else res = this.norm(left % right);
      this.steps.push({
        title:
          opVal === '*'
            ? 'Integer Multiplication'
            : opVal === '/'
            ? 'Integer Division'
            : 'Modulo Remainder',
        detail: `${this.fmt(left)} ${opVal} ${this.fmt(right)}`,
        expressionState: this.fmt(res),
      });
      left = res;
      opVal = this.peekOp();
    }
    return left;
  }

  private parseUnary(): bigint {
    const t = this.peek();
    if (t?.type === 'op' && (t.value === '+' || t.value === '-' || t.value === '~')) {
      this.consume();
      const inner = this.parseUnary();
      if (t.value === '+') return inner;
      if (t.value === '-') {
        const res = this.norm(-inner);
        this.steps.push({
          title: "Two's Complement Negation",
          detail: `-(${this.fmt(inner)})`,
          expressionState: this.fmt(res),
        });
        return res;
      }
      const res = this.norm(~maskUnsigned(inner, this.width));
      this.steps.push({
        title: `Bitwise NOT (~) masked to ${this.width}-bit`,
        detail: `~(${this.fmt(inner)})`,
        expressionState: this.fmt(res),
      });
      return res;
    }
    return this.parsePower();
  }

  private parsePower(): bigint {
    const base = this.parsePrimary();
    if (this.peekOp() === '**') {
      this.consume();
      const exp = this.parseUnary();
      if (exp < BIG_ZERO) throw new Error('Negative integer exponent is not supported in bitwise mode');
      const maxExp = BigInt(64);
      const clampedExp = exp > maxExp ? maxExp : exp;
      const res = this.norm(base ** clampedExp);
      this.steps.push({
        title: 'Integer Power (**)',
        detail: `${this.fmt(base)} ** ${clampedExp.toString()}`,
        expressionState: this.fmt(res),
      });
      return res;
    }
    return base;
  }

  private parsePrimary(): bigint {
    const t = this.peek();
    if (!t) throw new Error('Unexpected end of expression');

    if (t.type === 'num') {
      this.consume();
      return this.norm(t.value);
    }

    if (t.type === 'lparen') {
      this.consume();
      const val = this.parseBitOr();
      if (this.peek()?.type !== 'rparen') {
        throw new Error('Missing closing parenthesis ")"');
      }
      this.consume();
      return val;
    }

    if (t.type === 'id') {
      this.consume();
      if (this.peek()?.type !== 'lparen') {
        throw new Error(`Unknown identifier "${t.value}"`);
      }
      this.consume();
      const args: bigint[] = [];
      if (this.peek()?.type !== 'rparen') {
        args.push(this.parseBitOr());
        while (this.peek()?.type === 'comma') {
          this.consume();
          args.push(this.parseBitOr());
        }
      }
      if (this.peek()?.type !== 'rparen') {
        throw new Error(`Missing ")" in ${t.value}()`);
      }
      this.consume();
      return this.evalFunc(t.value, args);
    }

    throw new Error('Unexpected token in expression');
  }

  private evalFunc(name: string, args: bigint[]): bigint {
    const w = BigInt(this.width);
    switch (name) {
      case 'rol': {
        if (args.length !== 2) throw new Error('rol(x, n) expects 2 arguments');
        const u = maskUnsigned(args[0], this.width);
        const n = ((args[1] % w) + w) % w;
        const res = maskUnsigned((u << n) | (u >> (w - n)), this.width);
        this.steps.push({
          title: `Rotate Left (${this.width}-bit)`,
          detail: `rol(${this.fmt(u)}, ${n.toString()})`,
          expressionState: this.fmt(res),
        });
        return this.norm(res);
      }
      case 'ror': {
        if (args.length !== 2) throw new Error('ror(x, n) expects 2 arguments');
        const u = maskUnsigned(args[0], this.width);
        const n = ((args[1] % w) + w) % w;
        const res = maskUnsigned((u >> n) | (u << (w - n)), this.width);
        this.steps.push({
          title: `Rotate Right (${this.width}-bit)`,
          detail: `ror(${this.fmt(u)}, ${n.toString()})`,
          expressionState: this.fmt(res),
        });
        return this.norm(res);
      }
      case 'popcount': {
        if (args.length !== 1) throw new Error('popcount(x) expects 1 argument');
        let u = maskUnsigned(args[0], this.width);
        let count = BIG_ZERO;
        while (u > BIG_ZERO) {
          count += u & BIG_ONE;
          u >>= BIG_ONE;
        }
        this.steps.push({
          title: 'Population Count (Hamming Weight)',
          detail: `Count 1-bits in ${this.fmt(args[0])}`,
          expressionState: count.toString(10),
        });
        return count;
      }
      case 'clz': {
        if (args.length !== 1) throw new Error('clz(x) expects 1 argument');
        const u = maskUnsigned(args[0], this.width);
        let lz = BIG_ZERO;
        for (let i = this.width - 1; i >= 0; i--) {
          if (((u >> BigInt(i)) & BIG_ONE) === BIG_ONE) break;
          lz++;
        }
        this.steps.push({
          title: 'Count Leading Zeros',
          detail: `clz(${this.fmt(u)}) in ${this.width}-bit width`,
          expressionState: lz.toString(10),
        });
        return lz;
      }
      case 'bit': {
        if (args.length !== 1) throw new Error('bit(n) expects 1 argument');
        const n = args[0];
        if (n < BIG_ZERO || n >= w) throw new Error(`Bit index must be 0..${this.width - 1}`);
        const res = BIG_ONE << n;
        this.steps.push({
          title: 'Bit Mask (1 << n)',
          detail: `1 << ${n.toString()}`,
          expressionState: this.fmt(res),
        });
        return this.norm(res);
      }
      case 'setbit': {
        if (args.length !== 2) throw new Error('setbit(x, n) expects 2 arguments');
        const n = args[1];
        if (n < BIG_ZERO || n >= w) throw new Error(`Bit index must be 0..${this.width - 1}`);
        const res = maskUnsigned(args[0], this.width) | (BIG_ONE << n);
        this.steps.push({
          title: `Set bit ${n.toString()}`,
          detail: `${this.fmt(args[0])} | (1 << ${n.toString()})`,
          expressionState: this.fmt(res),
        });
        return this.norm(res);
      }
      case 'clrbit': {
        if (args.length !== 2) throw new Error('clrbit(x, n) expects 2 arguments');
        const n = args[1];
        if (n < BIG_ZERO || n >= w) throw new Error(`Bit index must be 0..${this.width - 1}`);
        const res = maskUnsigned(args[0], this.width) & ~(BIG_ONE << n);
        this.steps.push({
          title: `Clear bit ${n.toString()}`,
          detail: `${this.fmt(args[0])} & ~(1 << ${n.toString()})`,
          expressionState: this.fmt(res),
        });
        return this.norm(res);
      }
      default:
        throw new Error(`Unknown programmer function "${name}()"`);
    }
  }
}

export function evaluateProgrammerExpression(
  expression: string,
  defaultRadix: RadixBase,
  wordWidth: WordWidth,
  signed: boolean
): ProgrammerEvaluation {
  const tokens = tokenizeProgrammer(expression.trim(), defaultRadix);
  const parser = new ProgrammerParser(tokens, wordWidth, signed);
  const maskedResult = parser.parse();
  const formatted = formatProgrammerFormats(maskedResult, wordWidth, signed);

  const steps: ProgrammerStep[] = [
    {
      title: 'Parse expression & apply word mask',
      detail: `Base-${defaultRadix} input evaluated in ${wordWidth}-bit ${signed ? 'signed' : 'unsigned'} mode`,
      expressionState: expression.trim(),
    },
    ...parser.steps,
    {
      title: 'Convert result across radices',
      detail: `DEC ${formatted.dec} · HEX 0x${formatted.hex} · OCT 0o${formatted.oct}`,
      expressionState: `0b${formatted.bin}`,
    },
  ];

  return {
    ...formatted,
    steps,
  };
}
