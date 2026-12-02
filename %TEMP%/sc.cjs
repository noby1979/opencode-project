"use strict";
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
var symbolic_calculus_exports = {};
__export(symbolic_calculus_exports, {
  bisectionRoot: () => bisectionRoot,
  computeLimit: () => computeLimit,
  containsVariable: () => containsVariable,
  definiteIntegralNumeric: () => definiteIntegralNumeric,
  differentiate: () => differentiate,
  evalNumeric: () => evalNumeric,
  indefiniteIntegral: () => indefiniteIntegral,
  integrateSymbolic: () => integrateSymbolic,
  newtonRoot: () => newtonRoot,
  nthSymbolicDerivative: () => nthSymbolicDerivative,
  numericDerivativeAt: () => numericDerivativeAt,
  parseSymbolic: () => parseSymbolic,
  renderSym: () => renderSym,
  simplify: () => simplify,
  substitute: () => substitute,
  symEq: () => symEq,
  symbolicDerivative: () => symbolicDerivative,
  taylorSeries: () => taylorSeries,
  verifyAntiderivative: () => verifyAntiderivative
});
module.exports = __toCommonJS(symbolic_calculus_exports);
const NUM0 = { k: "num", v: 0 };
const NUM1 = { k: "num", v: 1 };
const PI = { k: "sym", name: "pi" };
const E_CONST = { k: "sym", name: "e" };
const CONST_NAMES = /* @__PURE__ */ new Set(["pi", "PI", "\u03C0", "e", "E"]);
function isNum(n, v) {
  return n.k === "num" && (v === void 0 || n.v === v);
}
function isConstantSymbol(n) {
  return n.k === "sym" && (n.name === "pi" || n.name === "e");
}
function roundSig(v, sig = 12) {
  if (!Number.isFinite(v)) return v;
  if (v === 0) return 0;
  const mag = Math.pow(10, sig - 1 - Math.floor(Math.log10(Math.abs(v))));
  return Math.round(v * mag) / mag;
}
function numToStr(v) {
  if (!Number.isFinite(v)) return "Undefined";
  if (Number.isInteger(v) && Math.abs(v) < 1e15) return String(v);
  const rounded = roundSig(v);
  if (Number.isInteger(rounded) && Math.abs(rounded) < 1e15) return String(rounded);
  return String(rounded);
}
const SUPERSCRIPT_MAP = {
  "\u2070": "0",
  "\xB9": "1",
  "\xB2": "2",
  "\xB3": "3",
  "\u2074": "4",
  "\u2075": "5",
  "\u2076": "6",
  "\u2077": "7",
  "\u2078": "8",
  "\u2079": "9",
  "\u207B": "-"
};
function normalizeInput(raw) {
  let s = raw.replace(/×/g, "*").replace(/÷/g, "/").replace(/−|–|—/g, "-").replace(/√\(/g, "sqrt(").replace(/π/g, "pi").replace(/\bPI\b/g, "pi").trim();
  s = s.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻]+/g, (m) => {
    const digits = Array.from(m).map((c) => SUPERSCRIPT_MAP[c] ?? c).join("");
    return `^${digits}`;
  });
  s = s.replace(/√([a-zA-Z0-9.]+)/g, "sqrt($1)");
  return s;
}
const FUNC_ALIASES = {
  ln: "ln",
  log: "log",
  // base-10 log in the app's main engine
  log10: "log",
  log2: "log2",
  exp: "exp",
  sqrt: "sqrt",
  cbrt: "cbrt",
  sin: "sin",
  cos: "cos",
  tan: "tan",
  sec: "sec",
  csc: "csc",
  cosec: "csc",
  cot: "cot",
  asin: "asin",
  arcsin: "asin",
  acos: "acos",
  arccos: "acos",
  atan: "atan",
  arctan: "atan",
  sinh: "sinh",
  cosh: "cosh",
  tanh: "tanh",
  asinh: "asinh",
  arcsinh: "asinh",
  acosh: "acosh",
  arccosh: "acosh",
  atanh: "atanh",
  arctanh: "atanh",
  abs: "abs"
};
class SymParser {
  constructor(input, variable) {
    this.input = input;
    this.variable = variable;
    this.pos = 0;
  }
  parse() {
    const node = this.parseAddSub();
    if (this.pos < this.input.length) {
      throw new Error(`Unexpected token "${this.input.slice(this.pos, this.pos + 8)}"`);
    }
    return node;
  }
  peek() {
    return this.input[this.pos] ?? "";
  }
  skipWs() {
    while (/\s/.test(this.peek())) this.pos++;
  }
  parseAddSub() {
    let left = this.parseMulDiv();
    while (true) {
      this.skipWs();
      const ch = this.peek();
      if (ch === "+" || ch === "-") {
        this.pos++;
        const right = this.parseMulDiv();
        left = { k: "bin", op: ch, l: left, r: right };
      } else break;
    }
    return left;
  }
  parseMulDiv() {
    let left = this.parseUnary();
    while (true) {
      this.skipWs();
      const ch = this.peek();
      if (ch === "*" || ch === "/") {
        this.pos++;
        const right = this.parseUnary();
        left = { k: "bin", op: ch, l: left, r: right };
      } else if (this.startsValue()) {
        const right = this.parseUnary();
        left = { k: "bin", op: "*", l: left, r: right };
      } else break;
    }
    return left;
  }
  /** True when the upcoming token begins a value (implicit multiplication). */
  startsValue() {
    const ch = this.peek();
    if (ch === "" || ch === ")" || ch === ",") return false;
    if (/[0-9.]/.test(ch)) return true;
    if (ch === "(") return true;
    if (/[a-zA-Z_]/.test(ch)) return true;
    return false;
  }
  parseUnary() {
    this.skipWs();
    const ch = this.peek();
    if (ch === "-") {
      this.pos++;
      return { k: "neg", arg: this.parseUnary() };
    }
    if (ch === "+") {
      this.pos++;
      return this.parseUnary();
    }
    return this.parsePower();
  }
  parsePower() {
    const base = this.parseAtom();
    this.skipWs();
    if (this.peek() === "^") {
      this.pos++;
      const exp = this.parseUnary();
      return { k: "bin", op: "^", l: base, r: exp };
    }
    return base;
  }
  parseAtom() {
    this.skipWs();
    const ch = this.peek();
    if (ch === "") throw new Error("Unexpected end of expression");
    if (ch === "(") {
      this.pos++;
      const inner = this.parseAddSub();
      this.skipWs();
      if (this.peek() !== ")") throw new Error("Missing closing parenthesis");
      this.pos++;
      return inner;
    }
    if (/[0-9.]/.test(ch)) {
      let numStr = "";
      let hasDot = false;
      while (/[0-9.]/.test(this.peek())) {
        if (this.peek() === ".") {
          if (hasDot) throw new Error("Invalid decimal number");
          hasDot = true;
        }
        numStr += this.peek();
        this.pos++;
      }
      if ((this.peek() === "e" || this.peek() === "E") && /[0-9+-]/.test(this.input[this.pos + 1] ?? "") && (this.input[this.pos + 1] === "+" || this.input[this.pos + 1] === "-" || /[0-9]/.test(this.input[this.pos + 1] ?? ""))) {
        const save = this.pos;
        this.pos++;
        let expStr = "";
        if (this.peek() === "+" || this.peek() === "-") {
          expStr += this.peek();
          this.pos++;
        }
        let digits = "";
        while (/[0-9]/.test(this.peek())) {
          digits += this.peek();
          this.pos++;
        }
        if (digits) numStr += `e${expStr}${digits}`;
        else this.pos = save;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) throw new Error(`Invalid number "${numStr}"`);
      return { k: "num", v: val };
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = "";
      while (/[a-zA-Z0-9_]/.test(this.peek())) {
        id += this.peek();
        this.pos++;
      }
      if (CONST_NAMES.has(id)) {
        if (id === "pi" || id === "PI" || id === "\u03C0") return PI;
        return E_CONST;
      }
      const fn = FUNC_ALIASES[id.toLowerCase()];
      if (fn) {
        this.skipWs();
        if (this.peek() === "(") {
          this.pos++;
          const arg2 = this.parseAddSub();
          this.skipWs();
          if (this.peek() === ",") {
            throw new Error(`${id}() takes exactly one argument`);
          }
          if (this.peek() !== ")") throw new Error(`Missing ")" for ${id}`);
          this.pos++;
          return { k: "call", fn, arg: arg2 };
        }
        const arg = this.parseUnary();
        return { k: "call", fn, arg };
      }
      if (id.toLowerCase() === this.variable.toLowerCase()) {
        return { k: "sym", name: this.variable };
      }
      return { k: "sym", name: id };
    }
    throw new Error(`Unexpected character "${ch}"`);
  }
}
function parseSymbolic(raw, variable = "x", angleMode = "RAD") {
  const input = normalizeInput(raw);
  if (!input) return { ok: false, error: "Empty expression" };
  try {
    let node = new SymParser(input, variable).parse();
    if (angleMode !== "RAD") {
      node = convertTrigAngleMode(node, angleMode);
    }
    return { ok: true, node };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid expression" };
  }
}
const TRIG_FUNCS = /* @__PURE__ */ new Set(["sin", "cos", "tan", "sec", "csc", "cot"]);
const INVERSE_TRIG = /* @__PURE__ */ new Set(["asin", "acos", "atan"]);
function angleFactor(mode) {
  return mode === "DEG" ? Math.PI / 180 : mode === "GRAD" ? Math.PI / 200 : 1;
}
function convertTrigAngleMode(n, mode) {
  if (mode === "RAD") return n;
  const k = angleFactor(mode);
  const kInv = 1 / k;
  const kNum = { k: "num", v: k };
  const kInvNum = { k: "num", v: kInv };
  const walk = (node) => {
    switch (node.k) {
      case "num":
      case "sym":
        return node;
      case "neg":
        return { k: "neg", arg: walk(node.arg) };
      case "bin":
        return { k: "bin", op: node.op, l: walk(node.l), r: walk(node.r) };
      case "call": {
        const arg = walk(node.arg);
        if (TRIG_FUNCS.has(node.fn)) {
          return { k: "call", fn: node.fn, arg: smul(arg, kNum) };
        }
        if (INVERSE_TRIG.has(node.fn)) {
          return smul({ k: "call", fn: node.fn, arg }, kInvNum);
        }
        return { k: "call", fn: node.fn, arg };
      }
    }
  };
  return walk(n);
}
function sneg(a) {
  if (a.k === "num") return { k: "num", v: -a.v };
  if (a.k === "neg") return a.arg;
  if (a.k === "bin" && a.op === "+") return { k: "bin", op: "-", l: sneg(a.l), r: a.r };
  return { k: "neg", arg: a };
}
function sadd(a, b) {
  if (isNum(a, 0)) return b;
  if (isNum(b, 0)) return a;
  if (a.k === "num" && b.k === "num") return { k: "num", v: roundSig(a.v + b.v) };
  if (a.k === "neg") return ssub(b, a.arg);
  if (b.k === "neg") return ssub(a, b.arg);
  return { k: "bin", op: "+", l: a, r: b };
}
function ssub(a, b) {
  if (isNum(b, 0)) return a;
  if (isNum(a, 0)) return sneg(b);
  if (a.k === "num" && b.k === "num") return { k: "num", v: roundSig(a.v - b.v) };
  if (b.k === "neg") return sadd(a, b.arg);
  if (symEq(a, b)) return NUM0;
  return { k: "bin", op: "-", l: a, r: b };
}
function smul(a, b) {
  if (isNum(a, 0) || isNum(b, 0)) return NUM0;
  if (isNum(a, 1)) return b;
  if (isNum(b, 1)) return a;
  if (isNum(a, -1)) return sneg(b);
  if (isNum(b, -1)) return sneg(a);
  if (a.k === "num" && b.k === "num") return { k: "num", v: roundSig(a.v * b.v) };
  if (a.k === "num" && b.k === "bin" && b.op === "*" && b.l.k === "num") {
    return smul({ k: "num", v: roundSig(a.v * b.l.v) }, b.r);
  }
  if (b.k === "num" && a.k === "bin" && a.op === "*" && a.l.k === "num") {
    return smul({ k: "num", v: roundSig(b.v * a.l.v) }, a.r);
  }
  if (a.k === "neg" && b.k === "neg") return smul(a.arg, b.arg);
  if (a.k === "neg") return sneg(smul(a.arg, b));
  if (b.k === "neg") return sneg(smul(a, b.arg));
  return { k: "bin", op: "*", l: a, r: b };
}
function sdiv(a, b) {
  if (isNum(a, 0)) return NUM0;
  if (isNum(b, 1)) return a;
  if (isNum(b, -1)) return sneg(a);
  if (a.k === "num" && b.k === "num" && b.v !== 0) return { k: "num", v: roundSig(a.v / b.v) };
  if (b.k === "num" && b.v !== 0) {
    if (a.k === "num") return { k: "num", v: roundSig(a.v / b.v) };
    return smul({ k: "num", v: roundSig(1 / b.v) }, a);
  }
  if (symEq(a, b)) return NUM1;
  if (b.k === "neg") return sneg(sdiv(a, b.arg));
  if (a.k === "neg") return sneg(sdiv(a.arg, b));
  return { k: "bin", op: "/", l: a, r: b };
}
function spow(a, b) {
  if (isNum(b, 0)) return NUM1;
  if (isNum(b, 1)) return a;
  if (isNum(a, 0)) return NUM0;
  if (isNum(a, 1)) return NUM1;
  if (a.k === "num" && b.k === "num") {
    const v = Math.pow(a.v, b.v);
    if (Number.isFinite(v)) return { k: "num", v: roundSig(v) };
  }
  return { k: "bin", op: "^", l: a, r: b };
}
function symEq(a, b) {
  if (a.k !== b.k) return false;
  switch (a.k) {
    case "num":
      return Math.abs(a.v - b.v) < 1e-12;
    case "sym":
      return a.name === b.name;
    case "neg":
      return symEq(a.arg, b.arg);
    case "bin": {
      const bb = b;
      return a.op === bb.op && symEq(a.l, bb.l) && symEq(a.r, bb.r);
    }
    case "call": {
      const bb = b;
      return a.fn === bb.fn && symEq(a.arg, bb.arg);
    }
  }
}
function substitute(node, variable, replacement) {
  switch (node.k) {
    case "num":
      return node;
    case "sym":
      return node.name === variable ? replacement : node;
    case "neg":
      return { k: "neg", arg: substitute(node.arg, variable, replacement) };
    case "bin":
      return {
        k: "bin",
        op: node.op,
        l: substitute(node.l, variable, replacement),
        r: substitute(node.r, variable, replacement)
      };
    case "call":
      return { k: "call", fn: node.fn, arg: substitute(node.arg, variable, replacement) };
  }
}
function containsVariable(node, variable) {
  switch (node.k) {
    case "num":
      return false;
    case "sym":
      return node.name === variable;
    case "neg":
      return containsVariable(node.arg, variable);
    case "bin":
      return containsVariable(node.l, variable) || containsVariable(node.r, variable);
    case "call":
      return containsVariable(node.arg, variable);
  }
}
function simplify(node) {
  switch (node.k) {
    case "num":
    case "sym":
      return node;
    case "neg": {
      const arg = simplify(node.arg);
      if (arg.k === "num") return { k: "num", v: -arg.v };
      if (arg.k === "neg") return arg.arg;
      return { k: "neg", arg };
    }
    case "bin": {
      const l = simplify(node.l);
      const r = simplify(node.r);
      switch (node.op) {
        case "+":
          return sadd(l, r);
        case "-":
          return ssub(l, r);
        case "*":
          return smul(l, r);
        case "/":
          return sdiv(l, r);
        case "^":
          return spow(l, r);
      }
    }
    case "call": {
      const arg = simplify(node.arg);
      const call = { k: "call", fn: node.fn, arg };
      const numeric = evalNumeric(call, "x", NaN);
      if (numeric !== null && !containsVariable(call, "x")) {
        return { k: "num", v: roundSig(numeric) };
      }
      return call;
    }
  }
}
function evalNumeric(node, variable, value) {
  try {
    const v = evalNumericThrow(node, variable, value);
    return Number.isFinite(v) ? v : null;
  } catch {
    return null;
  }
}
function evalNumericThrow(node, variable, value) {
  switch (node.k) {
    case "num":
      return node.v;
    case "sym":
      if (node.name === variable) return value;
      if (node.name === "pi" || node.name === "\u03C0") return Math.PI;
      if (node.name === "e") return Math.E;
      throw new Error(`Unknown symbol ${node.name}`);
    case "neg":
      return -evalNumericThrow(node.arg, variable, value);
    case "bin": {
      const l = evalNumericThrow(node.l, variable, value);
      const r = evalNumericThrow(node.r, variable, value);
      switch (node.op) {
        case "+":
          return l + r;
        case "-":
          return l - r;
        case "*":
          return l * r;
        case "/":
          if (r === 0) throw new Error("division by zero");
          return l / r;
        case "^": {
          const v = Math.pow(l, r);
          if (Number.isNaN(v)) throw new Error("domain");
          return v;
        }
      }
    }
    case "call": {
      const a = evalNumericThrow(node.arg, variable, value);
      switch (node.fn) {
        case "sin":
          return Math.sin(a);
        case "cos":
          return Math.cos(a);
        case "tan":
          return Math.tan(a);
        case "sec":
          return 1 / Math.cos(a);
        case "csc":
          return 1 / Math.sin(a);
        case "cot":
          return Math.cos(a) / Math.sin(a);
        case "asin":
          return Math.asin(a);
        case "acos":
          return Math.acos(a);
        case "atan":
          return Math.atan(a);
        case "sinh":
          return Math.sinh(a);
        case "cosh":
          return Math.cosh(a);
        case "tanh":
          return Math.tanh(a);
        case "asinh":
          return Math.asinh(a);
        case "acosh":
          return Math.acosh(a);
        case "atanh":
          return Math.atanh(a);
        case "ln":
          return Math.log(a);
        case "log":
          return Math.log10(a);
        case "log2":
          return Math.log2(a);
        case "exp":
          return Math.exp(a);
        case "sqrt":
          return Math.sqrt(a);
        case "cbrt":
          return Math.cbrt(a);
        case "abs":
          return Math.abs(a);
        default:
          throw new Error(`Unknown function ${node.fn}`);
      }
    }
  }
}
const PREC = { add: 1, mul: 2, pow: 3, neg: 3.5, atom: 4 };
function renderSym(node, parentPrec = 0) {
  switch (node.k) {
    case "num": {
      const s = numToStr(node.v);
      return node.v < 0 && parentPrec > 0 ? `(${s})` : s;
    }
    case "sym":
      return node.name === "pi" ? "\u03C0" : node.name;
    case "neg": {
      const inner = renderSym(node.arg, PREC.neg);
      const s = `-${inner}`;
      return PREC.neg < parentPrec ? `(${s})` : s;
    }
    case "bin": {
      const prec = node.op === "+" || node.op === "-" ? PREC.add : node.op === "*" || node.op === "/" ? PREC.mul : PREC.pow;
      let out;
      if (node.op === "+") {
        out = `${renderSym(node.l, prec)} + ${renderSym(node.r, prec + 0.01)}`;
      } else if (node.op === "-") {
        out = `${renderSym(node.l, prec)} - ${renderSym(node.r, prec + 0.01)}`;
      } else if (node.op === "*") {
        out = `${renderSym(node.l, prec)}*${renderSym(node.r, prec + 0.01)}`;
      } else if (node.op === "/") {
        out = `${renderSym(node.l, prec)}/${renderSym(node.r, prec + 0.01)}`;
      } else {
        out = `${renderSym(node.l, prec + 0.01)}^${renderSym(node.r, prec)}`;
      }
      return prec < parentPrec ? `(${out})` : out;
    }
    case "call":
      return `${node.fn}(${renderSym(node.arg, 0)})`;
  }
}
function differentiate(node, variable = "x", steps) {
  const d = diff(node, variable, steps);
  return simplify(d);
}
function diff(node, v, steps) {
  const push = (rule, title, sub, result, note) => {
    steps?.push({ rule, title, sub, result, note });
    return result;
  };
  switch (node.k) {
    case "num":
      return NUM0;
    case "sym":
      if (node.name === v) {
        push("identity", `Derivative of ${v}`, node, NUM1, `d/d${v}(${v}) = 1`);
        return NUM1;
      }
      return NUM0;
    // constant symbol (pi, e, other letters)
    case "neg": {
      const darg = diff(node.arg, v, steps);
      return sneg(darg);
    }
    case "bin": {
      const { op, l, r } = node;
      if (op === "+") {
        push("sum", "Sum rule", node, NUM0, "(u + v)' = u' + v'");
        const dl = diff(l, v, steps);
        const dr = diff(r, v, steps);
        return sadd(dl, dr);
      }
      if (op === "-") {
        push("difference", "Difference rule", node, NUM0, "(u - v)' = u' - v'");
        const dl = diff(l, v, steps);
        const dr = diff(r, v, steps);
        return ssub(dl, dr);
      }
      if (op === "*") {
        const lConst = !containsVariable(l, v);
        const rConst = !containsVariable(r, v);
        if (lConst && rConst) return NUM0;
        if (lConst) {
          push("constant-multiple", "Constant multiple rule", node, NUM0, "(c\xB7v)' = c\xB7v'");
          return smul(l, diff(r, v, steps));
        }
        if (rConst) {
          push("constant-multiple", "Constant multiple rule", node, NUM0, "(u\xB7c)' = c\xB7u'");
          return smul(r, diff(l, v, steps));
        }
        push("product", "Product rule", node, NUM0, "(u\xB7v)' = u'\xB7v + u\xB7v'");
        const dl = diff(l, v, steps);
        const dr = diff(r, v, steps);
        return sadd(smul(dl, r), smul(l, dr));
      }
      if (op === "/") {
        const lConst = !containsVariable(l, v);
        const rConst = !containsVariable(r, v);
        if (lConst && rConst) return NUM0;
        if (rConst) {
          push("constant-multiple", "Constant denominator", node, NUM0, "(u/c)' = u'/c");
          return sdiv(diff(l, v, steps), r);
        }
        if (lConst) {
          push("quotient", "Reciprocal rule", node, NUM0, "(c/u)' = -c\xB7u'/u\xB2");
          const dr2 = diff(r, v, steps);
          return sneg(sdiv(smul(l, dr2), spow(r, { k: "num", v: 2 })));
        }
        push("quotient", "Quotient rule", node, NUM0, "(u/v)' = (u'\xB7v - u\xB7v')/v\xB2");
        const dl = diff(l, v, steps);
        const dr = diff(r, v, steps);
        return sdiv(ssub(smul(dl, r), smul(l, dr)), spow(r, { k: "num", v: 2 }));
      }
      if (op === "^") {
        return diffPower(l, r, v, node, steps);
      }
      break;
    }
    case "call":
      return diffCall(node, v, steps);
    default:
      return NUM0;
  }
  return NUM0;
}
function diffPower(base, exp, v, whole, steps) {
  const baseHasV = containsVariable(base, v);
  const expHasV = containsVariable(exp, v);
  if (!baseHasV && !expHasV) return NUM0;
  if (!expHasV) {
    if (exp.k === "num") {
      const n = exp.v;
      const reduced = spow(base, { k: "num", v: n - 1 });
      const dbase = diff(base, v, steps);
      if (isNum(base)) return NUM0;
      const core = smul({ k: "num", v: roundSig(n) }, reduced);
      const out3 = smul(core, dbase);
      pushStep(steps, "power", `Power rule (n=${numToStr(n)})`, whole, out3, `(u^n)' = n\xB7u^(n-1)\xB7u'`);
      return out3;
    }
    if (!baseHasV) {
      const du3 = diff(exp, v, steps);
      const lnA = { k: "call", fn: "ln", arg: base };
      const out3 = smul(spow(base, exp), smul(lnA, du3));
      pushStep(steps, "chain", "Constant-base exponential", whole, out3, "(a^u)' = a^u\xB7ln(a)\xB7u'");
      return out3;
    }
    const du2 = diff(base, v, steps);
    const out2 = smul(exp, smul(spow(base, ssub(exp, NUM1)), du2));
    pushStep(steps, "power", "Power rule", whole, out2, "(u^c)' = c\xB7u^(c-1)\xB7u'");
    return out2;
  }
  if (!baseHasV) {
    const du2 = diff(exp, v, steps);
    const lnA = { k: "call", fn: "ln", arg: base };
    const out2 = smul(spow(base, exp), smul(lnA, du2));
    pushStep(steps, "chain", "Constant-base exponential", whole, out2, "(a^u)' = a^u\xB7ln(a)\xB7u'");
    return out2;
  }
  const du = diff(base, v, steps);
  const dv = diff(exp, v, steps);
  const lnU = { k: "call", fn: "ln", arg: base };
  const out = smul(
    spow(base, exp),
    sadd(smul(dv, lnU), sdiv(smul(exp, du), base))
  );
  pushStep(steps, "chain", "General power rule (u^v)", whole, out, "(u^v)' = u^v\xB7(v'\xB7ln(u) + v\xB7u'/u)");
  return out;
}
function pushStep(steps, rule, title, sub, result, note) {
  steps?.push({ rule, title, sub, result, note });
}
function diffCall(node, v, steps) {
  const arg = node.arg;
  const fn = node.fn;
  const darg = diff(arg, v, steps);
  const innerConst = !containsVariable(arg, v);
  if (innerConst && !(isNum(arg) && false)) {
    if (isNum(arg) || isConstantSymbol(arg) || !containsVariable(arg, v)) {
      return NUM0;
    }
  }
  const wrap = (derivOuter, rule, title, note) => {
    const out = smul(derivOuter, darg);
    pushStep(steps, rule, title, node, out, note);
    return out;
  };
  switch (fn) {
    case "sin":
      return wrap({ k: "call", fn: "cos", arg }, "trig", "Derivative of sin", "sin' = cos \xB7 u'");
    case "cos":
      return wrap(sneg({ k: "call", fn: "sin", arg }), "trig", "Derivative of cos", "cos' = -sin \xB7 u'");
    case "tan":
      return wrap(spow({ k: "call", fn: "sec", arg }, { k: "num", v: 2 }), "trig", "Derivative of tan", "tan' = sec\xB2 \xB7 u'");
    case "sec":
      return wrap(smul({ k: "call", fn: "sec", arg }, { k: "call", fn: "tan", arg }), "trig", "Derivative of sec", "sec' = sec\xB7tan \xB7 u'");
    case "csc":
      return wrap(sneg(smul({ k: "call", fn: "csc", arg }, { k: "call", fn: "cot", arg })), "trig", "Derivative of csc", "csc' = -csc\xB7cot \xB7 u'");
    case "cot":
      return wrap(sneg(spow({ k: "call", fn: "csc", arg }, { k: "num", v: 2 })), "trig", "Derivative of cot", "cot' = -csc\xB2 \xB7 u'");
    case "asin":
      return wrap(sdiv(NUM1, { k: "call", fn: "sqrt", arg: ssub(NUM1, spow(arg, { k: "num", v: 2 })) }), "inverse-trig", "Derivative of arcsin", "asin' = u'/\u221A(1-u\xB2)");
    case "acos":
      return wrap(sneg(sdiv(NUM1, { k: "call", fn: "sqrt", arg: ssub(NUM1, spow(arg, { k: "num", v: 2 })) })), "inverse-trig", "Derivative of arccos", "acos' = -u'/\u221A(1-u\xB2)");
    case "atan":
      return wrap(sdiv(NUM1, sadd(NUM1, spow(arg, { k: "num", v: 2 }))), "inverse-trig", "Derivative of arctan", "atan' = u'/(1+u\xB2)");
    case "sinh":
      return wrap({ k: "call", fn: "cosh", arg }, "hyperbolic", "Derivative of sinh", "sinh' = cosh \xB7 u'");
    case "cosh":
      return wrap({ k: "call", fn: "sinh", arg }, "hyperbolic", "Derivative of cosh", "cosh' = sinh \xB7 u'");
    case "tanh":
      return wrap(ssub(NUM1, spow({ k: "call", fn: "tanh", arg }, { k: "num", v: 2 })), "hyperbolic", "Derivative of tanh", "tanh' = (1 - tanh\xB2) \xB7 u'");
    case "asinh":
      return wrap(sdiv(NUM1, { k: "call", fn: "sqrt", arg: sadd(spow(arg, { k: "num", v: 2 }), NUM1) }), "inverse-hyperbolic", "Derivative of arcsinh", "asinh' = u'/\u221A(u\xB2+1)");
    case "acosh":
      return wrap(sdiv(NUM1, smul({ k: "call", fn: "sqrt", arg: ssub(arg, NUM1) }, { k: "call", fn: "sqrt", arg: sadd(arg, NUM1) })), "inverse-hyperbolic", "Derivative of arccosh", "acosh' = u'/(\u221A(u-1)\xB7\u221A(u+1))");
    case "atanh":
      return wrap(sdiv(NUM1, ssub(NUM1, spow(arg, { k: "num", v: 2 }))), "inverse-hyperbolic", "Derivative of arctanh", "atanh' = u'/(1-u\xB2)");
    case "exp":
      return wrap({ k: "call", fn: "exp", arg }, "exp", "Derivative of exp", "exp' = exp(u) \xB7 u'");
    case "ln":
      return wrap(sdiv(NUM1, arg), "ln", "Derivative of ln", "ln' = u'/u");
    case "log": {
      const out = sdiv(darg, smul(arg, { k: "num", v: Math.LN10 }));
      pushStep(steps, "ln", "Derivative of log\u2081\u2080", node, out, "log' = u'/(u\xB7ln 10)");
      return out;
    }
    case "log2": {
      const out = sdiv(darg, smul(arg, { k: "num", v: Math.LN2 }));
      pushStep(steps, "ln", "Derivative of log\u2082", node, out, "log\u2082' = u'/(u\xB7ln 2)");
      return out;
    }
    case "sqrt": {
      const out = sdiv(darg, smul({ k: "num", v: 2 }, { k: "call", fn: "sqrt", arg }));
      pushStep(steps, "chain", "Derivative of sqrt", node, out, "\u221Au' = u'/(2\u221Au)");
      return out;
    }
    case "cbrt": {
      const out = sdiv(darg, smul({ k: "num", v: 3 }, spow({ k: "call", fn: "cbrt", arg }, { k: "num", v: 2 })));
      pushStep(steps, "chain", "Derivative of cbrt", node, out, "\u221Bu' = u'/(3\xB7\u221Bu\xB2)");
      return out;
    }
    case "abs": {
      const out = smul(sdiv(arg, { k: "call", fn: "abs", arg }), darg);
      pushStep(steps, "chain", "Derivative of |u|", node, out, "|u|' = (u/|u|)\xB7u'");
      return out;
    }
    default:
      return NUM0;
  }
}
let substitutionDepth = 0;
const MAX_SUBSTITUTION_DEPTH = 3;
function integrateSymbolic(nodeIn, variable = "x", steps) {
  const node = simplify(nodeIn);
  const push = (title, detail, expressionState) => {
    steps?.push({ title, detail, expressionState });
  };
  const v = variable;
  if (!containsVariable(node, v)) {
    const out = smul(node, { k: "sym", name: v });
    push("Constant rule", `\u222B${renderSym(node)} d${v} = ${renderSym(node)}\xB7${v}`, renderSym(out));
    return out;
  }
  if (node.k === "bin" && (node.op === "+" || node.op === "-")) {
    const left = integrateSymbolic(node.l, v, steps);
    const right = integrateSymbolic(node.r, v, steps);
    if (left === null || right === null) return null;
    const out = node.op === "+" ? sadd(left, right) : ssub(left, right);
    push("Sum rule", `\u222B(u ${node.op} w) d${v} = \u222Bu d${v} ${node.op} \u222Bw d${v}`, renderSym(out));
    return out;
  }
  if (node.k === "bin" && node.op === "*") {
    const { l, r } = node;
    const lConst = !containsVariable(l, v);
    const rConst = !containsVariable(r, v);
    if (lConst && !rConst) {
      const inner = integrateSymbolic(r, v, steps);
      if (inner === null) return null;
      const out = smul(l, inner);
      push("Constant multiple rule", `\u222Bc\xB7u d${v} = c\xB7\u222Bu d${v}`, renderSym(out));
      return out;
    }
    if (rConst && !lConst) {
      const inner = integrateSymbolic(l, v, steps);
      if (inner === null) return null;
      const out = smul(r, inner);
      push("Constant multiple rule", `\u222Bu\xB7c d${v} = c\xB7\u222Bu d${v}`, renderSym(out));
      return out;
    }
    const prod = tryIntegrateProduct(l, r, v, steps);
    if (prod !== null) return prod;
    const substProd = trySubstitutionPatterns(node, v, steps);
    if (substProd !== null) return substProd;
    const innerConst = extractConstantFactor(node, v);
    if (innerConst !== null) {
      const rest = innerConst.rest;
      const integ = integrateSymbolic(rest, v, steps);
      if (integ !== null) return smul(innerConst.factor, integ);
    }
  }
  if (node.k === "neg") {
    const inner = integrateSymbolic(node.arg, v, steps);
    if (inner === null) return null;
    return sneg(inner);
  }
  const subst = trySubstitutionPatterns(node, v, steps);
  if (subst !== null) return subst;
  const table = integrateTable(node, v, steps);
  if (table !== null) return table;
  return null;
}
function tryIntegrateProduct(l, r, v, steps) {
  const combined = combinePowers(l, r, v);
  if (combined !== null) {
    return integrateSymbolic(combined, v, steps);
  }
  return null;
}
function extractConstantFactor(node, v) {
  if (node.k !== "bin" || node.op !== "*") return null;
  let factor = NUM1;
  const restParts = [];
  const walk = (n) => {
    if (n.k === "bin" && n.op === "*") {
      walk(n.l);
      walk(n.r);
      return;
    }
    if (!containsVariable(n, v) && n.k === "num") {
      factor = smul(factor, n);
      return;
    }
    restParts.push(n);
  };
  walk(node);
  if (isNum(factor, 1)) return null;
  let rest = NUM1;
  for (const p of restParts) rest = smul(rest, p);
  if (isNum(rest, 1) || !containsVariable(rest, v)) return null;
  return { factor, rest };
}
function combinePowers(l, r, v) {
  const asPow = (n) => {
    if (n.k === "bin" && n.op === "^") return { base: n.l, exp: n.r };
    if (containsVariable(n, v)) return { base: n, exp: NUM1 };
    return null;
  };
  const a = asPow(l);
  const b = asPow(r);
  if (!a || !b) return null;
  if (!symEq(a.base, b.base)) return null;
  if (containsVariable(a.exp, v) || containsVariable(b.exp, v)) return null;
  const expSum = simplify(sadd(a.exp, b.exp));
  return spow(a.base, expSum);
}
function collectInnerCandidates(node, v, acc) {
  switch (node.k) {
    case "num":
    case "sym":
      break;
    case "neg":
      collectInnerCandidates(node.arg, v, acc);
      break;
    case "bin":
      if (containsVariable(node, v) && node.op !== "^") acc.push(node);
      if (node.op === "^" && containsVariable(node.l, v)) acc.push(node.l);
      collectInnerCandidates(node.l, v, acc);
      collectInnerCandidates(node.r, v, acc);
      break;
    case "call":
      if (containsVariable(node.arg, v)) acc.push(node.arg);
      collectInnerCandidates(node.arg, v, acc);
      break;
  }
  return acc;
}
function trySubstitutionPatterns(node, v, steps) {
  if (substitutionDepth >= MAX_SUBSTITUTION_DEPTH) return null;
  const cf = extractConstantFactor(node, v);
  const multiplier0 = cf ? cf.factor : NUM1;
  const base = cf ? cf.rest : node;
  const nodeS = simplify(base);
  let multiplier = multiplier0;
  let rest = nodeS;
  if (nodeS.k === "bin" && nodeS.op === "*") {
    if (!containsVariable(nodeS.l, v)) {
      multiplier = smul(multiplier, nodeS.l);
      rest = nodeS.r;
    } else if (!containsVariable(nodeS.r, v)) {
      multiplier = smul(multiplier, nodeS.r);
      rest = nodeS.l;
    }
  }
  const candidates = collectInnerCandidates(rest, v, []);
  candidates.push(rest);
  for (const inner of candidates) {
    if (!containsVariable(inner, v) || symEq(inner, { k: "sym", name: v })) continue;
    const du = simplify(differentiate(inner, v));
    if (isNum(du, 0)) continue;
    let quotient;
    let duScale = NUM1;
    const duConst = extractConstantFactor(du, v);
    if (duConst !== null) {
      quotient = simplify(sdiv(rest, duConst.rest));
      duScale = sdiv(NUM1, duConst.factor);
    } else if (du.k === "num" && du.v !== 0) {
      quotient = simplify(sdiv(rest, NUM1));
      duScale = sdiv(NUM1, du);
    } else {
      quotient = simplify(sdiv(rest, du));
    }
    if (quotientReferencesOnlyViaU(quotient, inner, v)) {
      const qInU = replaceWithU(quotient, inner, v);
      substitutionDepth++;
      const antiderivInU = integrateSymbolic(qInU, "u", steps);
      substitutionDepth--;
      if (antiderivInU !== null) {
        const back = substitute(antiderivInU, "u", inner);
        const out = smul(smul(multiplier, duScale), simplify(back));
        steps?.push({
          title: "u-substitution",
          detail: `Let u = ${renderSym(inner)}; du = ${renderSym(du)} d${v}; \u222B\u2026 = \u222Bq(u) du`,
          expressionState: renderSym(out)
        });
        const dCheck = simplify(differentiate(simplify(back), v));
        if (verifyAntiderivative(node, out, v) || verifyAntiderivative(node, simplify(back), v) || verifyAntiderivative(rest, simplify(back), v) || verifyAntiderivative(rest, dCheck, v)) return out;
      }
    }
  }
  return null;
}
function replaceWithU(quotient, inner, _v) {
  const U = { k: "sym", name: "u" };
  const replace = (n) => {
    if (symEq(n, inner)) return U;
    switch (n.k) {
      case "num":
      case "sym":
        return n;
      case "neg":
        return { k: "neg", arg: replace(n.arg) };
      case "bin":
        return { k: "bin", op: n.op, l: replace(n.l), r: replace(n.r) };
      case "call":
        return { k: "call", fn: n.fn, arg: replace(n.arg) };
    }
  };
  return replace(quotient);
}
function quotientReferencesOnlyViaU(q, inner, v) {
  const U = { k: "sym", name: "__u__" };
  const replaced = replaceWithUNamed(q, inner, U);
  return !containsVariable(replaced, v);
}
function replaceWithUNamed(q, inner, U) {
  const replace = (n) => {
    if (symEq(n, inner)) return U;
    switch (n.k) {
      case "num":
      case "sym":
        return n;
      case "neg":
        return { k: "neg", arg: replace(n.arg) };
      case "bin":
        return { k: "bin", op: n.op, l: replace(n.l), r: replace(n.r) };
      case "call":
        return { k: "call", fn: n.fn, arg: replace(n.arg) };
    }
  };
  return replace(q);
}
function verifyAntiderivative(integrand, antiderivative, variable) {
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
function integrateTable(node, v, steps) {
  const push = (title, detail, expressionState) => {
    steps?.push({ title, detail, expressionState });
  };
  const V = { k: "sym", name: v };
  if (symEq(node, V)) {
    const out = spow(V, { k: "num", v: 2 });
    const half = sdiv(out, { k: "num", v: 2 });
    push("Power rule", `\u222B${v} d${v} = ${v}\xB2/2`, renderSym(half));
    return half;
  }
  if (node.k === "bin" && node.op === "^" && symEq(node.l, V)) {
    const exp = node.r;
    if (!containsVariable(exp, v)) {
      if (isNum(exp, -1)) {
        const out2 = { k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: V } };
        push("Reciprocal rule", `\u222B${v}\u207B\xB9 d${v} = ln|${v}|`, renderSym(out2));
        return out2;
      }
      const n1 = sadd(exp, NUM1);
      const out = sdiv(spow(V, n1), n1);
      push("Power rule", `\u222B${v}^n d${v} = ${v}^(n+1)/(n+1)`, renderSym(out));
      return out;
    }
  }
  if (node.k === "bin" && node.op === "/") {
    if (isNum(node.l, 1) && symEq(node.r, V)) {
      const out = { k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: V } };
      push("Reciprocal rule", `\u222B1/${v} d${v} = ln|${v}|`, renderSym(out));
      return out;
    }
    const lin = matchLinear(node.r, v);
    if (isNum(node.l, 1) && lin) {
      const out = sdiv({ k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: node.r } }, lin.a);
      push("Linear reciprocal", `\u222B1/(a\xB7${v}+b) d${v} = (1/a)\xB7ln|a\xB7${v}+b|`, renderSym(out));
      return out;
    }
    if (!containsVariable(node.l, v) && lin) {
      const out = smul(sdiv(node.l, lin.a), { k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: node.r } });
      push("Linear reciprocal", `\u222Bc/(a\xB7${v}+b) d${v} = (c/a)\xB7ln|a\xB7${v}+b|`, renderSym(out));
      return out;
    }
  }
  const linPow = matchPowerOfLinear(node, v);
  if (linPow) {
    const { inner, a, n } = linPow;
    if (isNum(n, -1)) {
      const out2 = sdiv({ k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: inner } }, a);
      push("Linear reciprocal", `\u222B(a\xB7${v}+b)\u207B\xB9 d${v} = (1/a)\xB7ln|a\xB7${v}+b|`, renderSym(out2));
      return out2;
    }
    const n1 = sadd(n, NUM1);
    const out = sdiv(spow(inner, n1), smul(a, n1));
    push("Power rule + linear substitution", `\u222B(a\xB7${v}+b)^n d${v} = (a\xB7${v}+b)^(n+1)/(a\xB7(n+1))`, renderSym(out));
    return out;
  }
  if (node.k === "call") {
    const lin = matchLinear(node.arg, v);
    const duFactor = lin ? lin.a : null;
    const scale = (antideriv) => duFactor ? sdiv(antideriv, duFactor) : antideriv;
    const u = node.arg;
    switch (node.fn) {
      case "sin":
        return lin ? sneg(scale({ k: "call", fn: "cos", arg: u })) : null;
      case "cos":
        return lin ? scale({ k: "call", fn: "sin", arg: u }) : null;
      case "tan": {
        if (!lin) return null;
        const out = sneg(sdiv({ k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: { k: "call", fn: "cos", arg: u } } }, duFactor));
        push("Trig integral", `\u222Btan(u) du = -ln|cos(u)|`, renderSym(out));
        return out;
      }
      case "sec": {
        if (!lin) return null;
        const out = sdiv({ k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: sadd({ k: "call", fn: "sec", arg: u }, { k: "call", fn: "tan", arg: u }) } }, duFactor);
        push("Trig integral", `\u222Bsec(u) du = ln|sec(u) + tan(u)|`, renderSym(out));
        return out;
      }
      case "csc": {
        if (!lin) return null;
        const out = sneg(sdiv({ k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: sadd({ k: "call", fn: "csc", arg: u }, { k: "call", fn: "cot", arg: u }) } }, duFactor));
        push("Trig integral", `\u222Bcsc(u) du = -ln|csc(u) + cot(u)|`, renderSym(out));
        return out;
      }
      case "cot": {
        if (!lin) return null;
        const out = sdiv({ k: "call", fn: "ln", arg: { k: "call", fn: "abs", arg: { k: "call", fn: "sin", arg: u } } }, duFactor);
        push("Trig integral", `\u222Bcot(u) du = ln|sin(u)|`, renderSym(out));
        return out;
      }
      case "sec^2":
        return null;
      case "exp":
        return lin ? scale({ k: "call", fn: "exp", arg: u }) : null;
      case "sinh":
        return lin ? scale({ k: "call", fn: "cosh", arg: u }) : null;
      case "cosh":
        return lin ? scale({ k: "call", fn: "sinh", arg: u }) : null;
      case "ln": {
        if (!lin) return null;
        const out = sdiv(ssub(smul(u, { k: "call", fn: "ln", arg: u }), u), duFactor);
        push("Integration by parts", `\u222Bln(u) du = u\xB7ln(u) - u`, renderSym(out));
        return out;
      }
      case "sqrt": {
        if (!lin) return null;
        const out = smul(sdiv({ k: "num", v: 2 }, smul({ k: "num", v: 3 }, duFactor)), spow(u, { k: "num", v: 1.5 }));
        push("Power rule + linear substitution", `\u222B\u221Au du = (2/3)u^(3/2)`, renderSym(out));
        return out;
      }
      case "asin":
        if (!lin) return null;
        return null;
      // leave to numeric
      default:
        return null;
    }
  }
  if (node.k === "bin" && node.op === "^" && node.l.k === "call" && isNum(node.r, 2)) {
    const innerCall = node.l;
    const lin = matchLinear(innerCall.arg, v);
    if (lin) {
      if (innerCall.fn === "sec") {
        const out = sdiv({ k: "call", fn: "tan", arg: innerCall.arg }, lin.a);
        push("Trig integral", `\u222Bsec\xB2(u) du = tan(u)/a`, renderSym(out));
        return out;
      }
      if (innerCall.fn === "csc") {
        const out = sneg(sdiv({ k: "call", fn: "cot", arg: innerCall.arg }, lin.a));
        push("Trig integral", `\u222Bcsc\xB2(u) du = -cot(u)/a`, renderSym(out));
        return out;
      }
      if (innerCall.fn === "tan") {
        const out = ssub(sdiv({ k: "call", fn: "tan", arg: innerCall.arg }, lin.a), sdiv(innerCall.arg, lin.a));
        push("Trig integral", `\u222Btan\xB2(u) du = tan(u)/a - u/a`, renderSym(out));
        return out;
      }
      if (innerCall.fn === "cos") {
        const halfV = sdiv(V, { k: "num", v: 2 });
        const sin2u = { k: "call", fn: "sin", arg: smul({ k: "num", v: 2 }, innerCall.arg) };
        const out = sadd(halfV, sdiv(sin2u, smul({ k: "num", v: 4 }, lin.a)));
        push("Trig integral", `\u222Bcos\xB2(u) du = u/2 + sin(2u)/4`, renderSym(out));
        return out;
      }
      if (innerCall.fn === "sin") {
        const halfV = sdiv(V, { k: "num", v: 2 });
        const sin2u = { k: "call", fn: "sin", arg: smul({ k: "num", v: 2 }, innerCall.arg) };
        const out = ssub(halfV, sdiv(sin2u, smul({ k: "num", v: 4 }, lin.a)));
        push("Trig integral", `\u222Bsin\xB2(u) du = u/2 - sin(2u)/4`, renderSym(out));
        return out;
      }
    }
  }
  if (node.k === "bin" && node.op === "^" && isConstantSymbol(node.l) && node.l.name === "e") {
    const exp = node.r;
    if (symEq(exp, V)) {
      const out = spow(E_CONST, V);
      push("Exponential", `\u222Be^${v} d${v} = e^${v}`, renderSym(out));
      return out;
    }
    const lin = matchLinear(exp, v);
    if (lin) {
      const out = sdiv(spow(E_CONST, exp), lin.a);
      push("Exponential", `\u222Be^(a\xB7${v}+b) d${v} = e^(a\xB7${v}+b)/a`, renderSym(out));
      return out;
    }
  }
  if (node.k === "bin" && node.op === "^" && !containsVariable(node.l, v) && symEq(node.r, V)) {
    const a = node.l;
    if (!(a.k === "sym" && a.name === "e")) {
      const out = sdiv(spow(a, V), { k: "call", fn: "ln", arg: a });
      push("Exponential", `\u222Ba^${v} d${v} = a^${v}/ln(a)`, renderSym(out));
      return out;
    }
  }
  return null;
}
function matchLinear(inner, v) {
  const s = simplify(inner);
  const node = s;
  const { varPart, constPart } = splitConstant(s, v);
  if (!containsVariable(varPart, v)) return null;
  const a = extractLinearCoeff(varPart, v);
  if (a === null) return null;
  return { inner, a, b: constPart };
}
function splitConstant(n, v) {
  if (!containsVariable(n, v)) return { varPart: NUM0, constPart: n };
  if (n.k === "bin" && n.op === "+") {
    const l = splitConstant(n.l, v);
    const r = splitConstant(n.r, v);
    return { varPart: sadd(l.varPart, r.varPart), constPart: sadd(l.constPart, r.constPart) };
  }
  if (n.k === "bin" && n.op === "-") {
    const l = splitConstant(n.l, v);
    const r = splitConstant(n.r, v);
    return { varPart: ssub(l.varPart, r.varPart), constPart: ssub(l.constPart, r.constPart) };
  }
  return { varPart: n, constPart: NUM0 };
}
function extractLinearCoeff(varPart, v) {
  const s = simplify(varPart);
  if (symEq(s, { k: "sym", name: v })) return NUM1;
  if (s.k === "neg" && symEq(s.arg, { k: "sym", name: v })) return { k: "num", v: -1 };
  if (s.k === "bin" && s.op === "*") {
    const lv = containsVariable(s.l, v);
    const rv = containsVariable(s.r, v);
    if (lv && !rv && symEq(s.r, { k: "sym", name: v })) return s.l;
    if (rv && !lv && symEq(s.l, { k: "sym", name: v })) return s.r;
  }
  return null;
}
function matchPowerOfLinear(node, v) {
  let base;
  let n;
  if (node.k === "bin" && node.op === "^") {
    base = node.l;
    n = node.r;
    if (containsVariable(n, v)) return null;
  } else {
    base = node;
    n = NUM1;
  }
  const lin = matchLinear(base, v);
  if (!lin) return null;
  if (symEq(lin.a, NUM0)) return null;
  return { inner: base, a: lin.a, n };
}
function indefiniteIntegral(raw, variable = "x", angleMode = "RAD") {
  const parsed = parseSymbolic(raw, variable, angleMode);
  if (!parsed.ok) {
    return {
      status: "failed",
      expr: null,
      antiderivative: null,
      steps: [],
      verification: { checked: false, maxError: null, note: "Parse error" },
      error: parsed.error
    };
  }
  const steps = [];
  const antiderivativeRaw = integrateSymbolic(parsed.node, variable, steps);
  if (antiderivativeRaw === null) {
    return {
      status: "failed",
      expr: null,
      antiderivative: null,
      steps,
      verification: {
        checked: false,
        maxError: null,
        note: "No elementary closed form found; use numerical integration for a definite value."
      },
      error: "Could not find an elementary antiderivative."
    };
  }
  const F = simplify(antiderivativeRaw);
  const verification = verifyNumeric(F, parsed.node, variable);
  return {
    status: "exact",
    expr: `${renderSym(F)} + C`,
    antiderivative: F,
    steps,
    verification,
    error: null
  };
}
function verifyNumeric(F, integrand, variable) {
  const Fp = simplify(differentiate(F, variable));
  const samples = [0.31, 0.73, 1.17, 1.91, 2.63, -0.47, -1.29, 3.7];
  let maxError = null;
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
    return { checked: false, maxError: null, note: "Could not numerically verify (domain restrictions)." };
  }
  const ok = (maxError ?? 1) < 1e-4;
  return {
    checked: true,
    maxError,
    note: ok ? `Verified numerically: d/d${variable}(F) \u2248 f at ${checked} sample points (max rel. error ${maxError.toExponential(2)}).` : `Warning: numeric check disagreed (max rel. error ${maxError.toExponential(2)}); inspect result.`
  };
}
function nthSymbolicDerivative(node, variable, order) {
  let cur = node;
  const n = Math.max(0, Math.trunc(order));
  for (let i = 0; i < n; i++) cur = differentiate(cur, variable);
  return cur;
}
function taylorSeries(raw, variable, center, order, angleMode = "RAD") {
  const parsed = parseSymbolic(raw, variable, angleMode);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const n = Math.max(0, Math.min(24, Math.trunc(order)));
  const a = center;
  let cur = parsed.node;
  const coeffs = [];
  let symbolicOK = true;
  const parts = [];
  for (let k = 0; k <= n; k++) {
    let dk = null;
    try {
      dk = simplify(cur);
    } catch {
      dk = null;
    }
    let ck = null;
    if (dk !== null) {
      const val = evalNumeric(dk, variable, a);
      if (val !== null) ck = val / factorial(k);
    }
    if (ck === null) {
      symbolicOK = false;
      ck = numericDerivativeAt(parsed.node, variable, a, k) / factorial(k);
    }
    coeffs.push(ck);
    const shifted = a === 0 ? { k: "sym", name: variable } : { k: "bin", op: "-", l: { k: "sym", name: variable }, r: { k: "num", v: a } };
    if (Number.isFinite(ck)) {
      const term = k === 0 ? { k: "num", v: roundSig(ck) } : smul({ k: "num", v: roundSig(ck) }, spow(shifted, { k: "num", v: k }));
      parts.push(term);
    }
    try {
      cur = differentiate(cur, variable);
    } catch {
      cur = NUM0;
    }
  }
  let poly = NUM0;
  for (const p of parts) poly = sadd(poly, p);
  poly = simplify(poly);
  let exact = symbolicOK;
  if (exact) {
    const next = simplify(cur);
    const val = evalNumeric(next, variable, a);
    const isZeroFn = isIdenticallyZero(next);
    exact = isZeroFn || val === 0 && !containsVariable(next, variable);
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
      errorNote: `Coefficients c_k = f\u207D\u1D4F\u207E(${numToStr(a)})/k!. ` + (exact ? "Exact polynomial match." : `Truncation remainder O((${shiftStr})^${n + 1}); verify convergence.`)
    }
  };
}
function isIdenticallyZero(n) {
  if (isNum(n, 0)) return true;
  const s = simplify(n);
  return isNum(s, 0);
}
function factorial(n) {
  let r = 1;
  for (let i = 2; i <= n; i++) r *= i;
  return r;
}
function numericDerivativeAt(f, variableOrPoint, point, order = 1) {
  let fn;
  let x0;
  if (typeof f === "function") {
    fn = f;
    x0 = variableOrPoint;
  } else {
    const variable = variableOrPoint;
    const at = point ?? 0;
    fn = (x) => evalNumeric(f, variable, x);
    x0 = at;
  }
  const n = Math.max(0, Math.trunc(order));
  if (n === 0) {
    const v = fn(x0);
    return v ?? NaN;
  }
  const h = n <= 2 ? 1e-3 : 0.015;
  let sum = 0;
  const binom = (nn, kk) => {
    let res = 1;
    for (let i = 1; i <= kk; i++) res = res * (nn - i + 1) / i;
    return res;
  };
  for (let k = 0; k <= n; k++) {
    const pt = fn(x0 + (n / 2 - k) * h);
    if (pt === null) return NaN;
    sum += (k % 2 === 0 ? 1 : -1) * binom(n, k) * pt;
  }
  return sum / Math.pow(h, n);
}
function sampleF(fn, x) {
  const v = fn(x);
  if (v === null || !Number.isFinite(v)) throw new Error(`f not finite at x=${x}`);
  return v;
}
function definiteIntegralNumeric(fn, a, b, rule = "simpson", intervals = 200) {
  if (a === b) return { value: 0, rule, intervals: 0, errorEstimate: 0, note: "Empty interval." };
  if (a > b) {
    const rev = definiteIntegralNumeric(fn, b, a, rule, intervals);
    return { ...rev, value: -rev.value };
  }
  const nRaw = Math.max(1, Math.trunc(intervals));
  const n = rule === "simpson" ? nRaw % 2 === 0 ? nRaw : nRaw + 1 : nRaw;
  const h = (b - a) / n;
  if (rule === "simpson") {
    const whole = simpsonRange(fn, a, b, n);
    const half = simpsonRange(fn, a, b, n * 2);
    const value = half;
    const errorEstimate = Math.abs(half - whole) / 15;
    return { value, rule, intervals: n * 2, errorEstimate, note: `Simpson + Richardson; h=${h / 2}` };
  }
  let sum = 0;
  if (rule === "trapezoid") {
    sum = 0.5 * sampleF(fn, a) + 0.5 * sampleF(fn, b);
    for (let i = 1; i < n; i++) sum += sampleF(fn, a + i * h);
    return { value: sum * h, rule, intervals: n, errorEstimate: null, note: `Trapezoid, n=${n}` };
  }
  if (rule === "midpoint") {
    for (let i = 0; i < n; i++) sum += sampleF(fn, a + (i + 0.5) * h);
    return { value: sum * h, rule, intervals: n, errorEstimate: null, note: `Midpoint, n=${n}` };
  }
  if (rule === "left-riemann") {
    for (let i = 0; i < n; i++) sum += sampleF(fn, a + i * h);
    return { value: sum * h, rule, intervals: n, errorEstimate: null, note: `Left Riemann, n=${n}` };
  }
  for (let i = 1; i <= n; i++) sum += sampleF(fn, a + i * h);
  return { value: sum * h, rule, intervals: n, errorEstimate: null, note: `Right Riemann, n=${n}` };
}
function simpsonRange(fn, a, b, n) {
  const h = (b - a) / n;
  let sum = sampleF(fn, a) + sampleF(fn, b);
  for (let i = 1; i < n; i++) {
    sum += (i % 2 === 0 ? 2 : 4) * sampleF(fn, a + i * h);
  }
  return sum * h / 3;
}
function computeLimit(fn, point, side = "two-sided") {
  const hs = [0.1, 0.01, 1e-3, 1e-4, 1e-5, 1e-6, 1e-7, 1e-8];
  const trace = [];
  const evalSide = (h) => {
    const x = side === "left" ? point - h : side === "right" ? point + h : point + h;
    const v = fn(x);
    return v !== null && Number.isFinite(v) ? v : null;
  };
  const seqRight = hs.map((h) => evalSide(h));
  const seqLeft = hs.map((h) => {
    const v = fn(point - h);
    return v !== null && Number.isFinite(v) ? v : null;
  });
  for (let i = 0; i < hs.length; i++) {
    trace.push({ h: hs[i], value: side === "left" ? seqLeft[i] : seqRight[i] });
  }
  const analyze = (seq) => {
    const finite = seq.filter((v) => v !== null);
    if (finite.length === 0) {
      return { value: null, kind: "no-finite-samples" };
    }
    const last = finite[finite.length - 1];
    const prev = finite.length >= 2 ? finite[finite.length - 2] : last;
    if (Math.abs(last) > 1e8 && Math.abs(last) > Math.abs(prev) * 4) {
      return { value: null, kind: last > 0 ? "inf" : "-inf" };
    }
    if (finite.length >= 3) {
      const a = finite[finite.length - 3];
      const b = finite[finite.length - 2];
      const c = finite[finite.length - 1];
      const scale = Math.max(1, Math.abs(a), Math.abs(b), Math.abs(c));
      if (Math.abs(c - b) <= 1e-4 * scale && Math.abs(b - a) <= 1e-3 * scale) {
        return { value: c, kind: "converged" };
      }
    }
    if (finite.length >= 4) {
      const tail = finite.slice(-4);
      const spread = Math.max(...tail) - Math.min(...tail);
      const scale = Math.max(1, ...tail.map(Math.abs));
      if (spread > 0.5 * scale) return { value: null, kind: "oscillating" };
    }
    return { value: last, kind: "approx" };
  };
  if (side === "left") {
    const r = analyze(seqLeft);
    return {
      value: r.value,
      display: formatLimitValue(r),
      converged: r.kind === "converged",
      trace,
      note: `Left-hand limit as x \u2192 ${numToStr(point)}\u207B (${r.kind}).`
    };
  }
  if (side === "right") {
    const r = analyze(seqRight);
    return {
      value: r.value,
      display: formatLimitValue(r),
      converged: r.kind === "converged",
      trace,
      note: `Right-hand limit as x \u2192 ${numToStr(point)}\u207A (${r.kind}).`
    };
  }
  const L = analyze(seqRight);
  const R = analyze(seqLeft);
  const bothFinite = L.value !== null && R.value !== null;
  if (bothFinite) {
    const scale = Math.max(1, Math.abs(L.value), Math.abs(R.value));
    if (Math.abs(L.value - R.value) <= 1e-3 * scale) {
      const value = 0.5 * (L.value + R.value);
      return {
        value,
        display: numToStr(roundSig(value, 10)),
        converged: true,
        trace,
        note: "Two-sided limit: left & right approaches agree."
      };
    }
    return {
      value: null,
      display: "does not exist",
      converged: false,
      trace,
      note: `Left (${formatLimitValue(L)}) \u2260 right (${formatLimitValue(R)}); two-sided limit does not exist.`
    };
  }
  if (L.kind === "inf" && R.kind === "inf") {
    return { value: null, display: "\u221E", converged: false, trace, note: "Both sides diverge to +\u221E." };
  }
  if (L.kind === "-inf" && R.kind === "-inf") {
    return { value: null, display: "-\u221E", converged: false, trace, note: "Both sides diverge to -\u221E." };
  }
  return {
    value: null,
    display: "does not exist",
    converged: false,
    trace,
    note: "Two-sided limit does not exist (sides disagree or are undefined)."
  };
}
function formatLimitValue(r) {
  if (r.kind === "inf") return "\u221E";
  if (r.kind === "-inf") return "-\u221E";
  if (r.kind === "oscillating") return "oscillating";
  if (r.value === null) return "does not exist";
  return numToStr(roundSig(r.value, 10));
}
function bisectionRoot(fn, lo, hi, tol = 1e-10, maxIter = 200) {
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
function newtonRoot(fn, dfn, guess, tol = 1e-12, maxIter = 100) {
  const f = fn;
  const df = dfn ?? ((x) => numericDerivativeAt(fn, x, void 0, 1));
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
function symbolicDerivative(raw, variable = "x", angleMode = "RAD") {
  const parsed = parseSymbolic(raw, variable, angleMode);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  const steps = [];
  const collected = [];
  const d = differentiate(parsed.node, variable, collected);
  const ruleSteps = collected.map((c) => ({
    title: c.title,
    detail: `Apply to ${renderSym(c.sub)}${c.note ? ` \u2014 ${c.note}` : ""}`,
    expressionState: renderSym(c.result)
  }));
  const intro = {
    title: "Parse expression",
    detail: `f(${variable}) = ${renderSym(parsed.node)}; differentiate with respect to ${variable}`,
    expressionState: renderSym(parsed.node)
  };
  const finalStep = {
    title: "Simplify",
    detail: `Combine terms to obtain f'(${variable})`,
    expressionState: renderSym(d)
  };
  return {
    ok: true,
    expr: renderSym(d),
    node: d,
    steps: [intro, ...ruleSteps, finalStep]
  };
}
