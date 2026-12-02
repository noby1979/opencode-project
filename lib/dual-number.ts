// Automatic differentiation with dual numbers + transcendental rules.
// Used to verify symbolic derivatives in the symbolic calculus engine tests.

export interface Dual { a: number; b: number }

const num = (a: number): Dual => ({ a, b: 0 });

export function dAdd(x: Dual, y: Dual): Dual { return { a: x.a + y.a, b: x.b + y.b }; }
export function dSub(x: Dual, y: Dual): Dual { return { a: x.a - y.a, b: x.b - y.b }; }
export function dMul(x: Dual, y: Dual): Dual { return { a: x.a * y.a, b: x.b * y.a + x.a * y.b }; }
export function dDiv(x: Dual, y: Dual): Dual {
  return { a: x.a / y.a, b: (x.b * y.a - x.a * y.b) / (y.a * y.a) };
}
export function dPow(x: Dual, y: Dual): Dual {
  // (x^y)' = x^y * (y' ln x + y x'/x) ; handle constant-exponent numerically stable path
  if (y.b === 0) {
    const a = Math.pow(x.a, y.a);
    const b = y.a * Math.pow(x.a, y.a - 1) * x.b;
    return { a, b };
  }
  const base = Math.pow(x.a, y.a);
  const b = base * (y.b * Math.log(x.a) + (y.a * x.b) / x.a);
  return { a: base, b };
}
export function dSin(x: Dual): Dual { return { a: Math.sin(x.a), b: Math.cos(x.a) * x.b }; }
export function dCos(x: Dual): Dual { return { a: Math.cos(x.a), b: -Math.sin(x.a) * x.b }; }
export function dTan(x: Dual): Dual { const c = Math.cos(x.a); return { a: Math.tan(x.a), b: x.b / (c * c) }; }
export function dExp(x: Dual): Dual { const e = Math.exp(x.a); return { a: e, b: e * x.b }; }
export function dLn(x: Dual): Dual { return { a: Math.log(x.a), b: x.b / x.a }; }
export function dSqrt(x: Dual): Dual { const s = Math.sqrt(x.a); return { a: s, b: x.b / (2 * s) }; }
export function dAsin(x: Dual): Dual { return { a: Math.asin(x.a), b: x.b / Math.sqrt(1 - x.a * x.a) }; }
export function dAcos(x: Dual): Dual { return { a: Math.acos(x.a), b: -x.b / Math.sqrt(1 - x.a * x.a) }; }
export function dAtan(x: Dual): Dual { return { a: Math.atan(x.a), b: x.b / (1 + x.a * x.a) }; }
export function dSinh(x: Dual): Dual { return { a: Math.sinh(x.a), b: Math.cosh(x.a) * x.b }; }
export function dCosh(x: Dual): Dual { return { a: Math.cosh(x.a), b: Math.sinh(x.a) * x.b }; }
export function dTanh(x: Dual): Dual { const c = Math.cosh(x.a); return { a: Math.tanh(x.a), b: x.b / (c * c) }; }
export function dAbs(x: Dual): Dual { return { a: Math.abs(x.a), b: x.b * Math.sign(x.a) }; }

export const dConst = num;
