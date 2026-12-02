// Automatic differentiation with dual numbers: verify rules against known derivatives.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dAdd, dSub, dMul, dDiv, dPow, dSin, dCos, dTan, dExp, dLn, dSqrt,
  dAsin, dAcos, dAtan, dSinh, dCosh, dTanh, dAbs, dConst,
} from './dual-number.ts';

const EPS = 1e-9;

// f evaluated at x with seed b=1 -> derivative in .b
const deriv = (f: (d: { a: number; b: number }) => { a: number; b: number }, x: number) =>
  f({ a: x, b: 1 });

test('dual arithmetic rules', () => {
  const x = { a: 3, b: 1 };
  assert.deepEqual(dAdd(x, dConst(2)), { a: 5, b: 1 });
  assert.deepEqual(dSub(x, dConst(2)), { a: 1, b: 1 });
  // (x*x)' = 2x = 6
  assert.deepEqual(dMul(x, x), { a: 9, b: 6 });
  // (x/2)' = 1/2
  assert.deepEqual(dDiv(x, dConst(2)), { a: 1.5, b: 0.5 });
  // (2/x)' = -2/x^2
  const r = dDiv(dConst(2), x);
  assert.ok(Math.abs(r.a - 2 / 3) < EPS && Math.abs(r.b + 2 / 9) < EPS);
});

test('dual power rule', () => {
  // (x^3)' = 3x^2 ; at x=2 -> 12
  const r = deriv((d) => dPow(d, dConst(3)), 2);
  assert.ok(Math.abs(r.a - 8) < EPS && Math.abs(r.b - 12) < EPS);
  // constant exponent + variable base combos
  const s = deriv((d) => dPow(dConst(2), d), 3); // 2^x ln2 at 3
  assert.ok(Math.abs(s.b - 8 * Math.LN2) < 1e-6);
});

test('dual trig rules', () => {
  const x = 0.7;
  assert.ok(Math.abs(deriv(dSin, x).b - Math.cos(x)) < 1e-9);
  assert.ok(Math.abs(deriv(dCos, x).b + Math.sin(x)) < 1e-9);
  assert.ok(Math.abs(deriv(dTan, x).b - 1 / Math.cos(x) ** 2) < 1e-9);
});

test('dual exp/ln/sqrt', () => {
  const x = 1.3;
  assert.ok(Math.abs(deriv(dExp, x).b - Math.exp(x)) < 1e-9);
  assert.ok(Math.abs(deriv(dLn, x).b - 1 / x) < 1e-9);
  assert.ok(Math.abs(deriv(dSqrt, x).b - 1 / (2 * Math.sqrt(x))) < 1e-9);
});

test('dual inverse trig', () => {
  const x = 0.4;
  assert.ok(Math.abs(deriv(dAsin, x).b - 1 / Math.sqrt(1 - x * x)) < 1e-9);
  assert.ok(Math.abs(deriv(dAcos, x).b + 1 / Math.sqrt(1 - x * x)) < 1e-9);
  assert.ok(Math.abs(deriv(dAtan, x).b - 1 / (1 + x * x)) < 1e-9);
});

test('dual hyperbolic', () => {
  const x = 0.6;
  assert.ok(Math.abs(deriv(dSinh, x).b - Math.cosh(x)) < 1e-9);
  assert.ok(Math.abs(deriv(dCosh, x).b - Math.sinh(x)) < 1e-9);
  assert.ok(Math.abs(deriv(dTanh, x).b - 1 / Math.cosh(x) ** 2) < 1e-9);
});

test('dual abs', () => {
  assert.ok(Math.abs(deriv(dAbs, 2).b - 1) < EPS);
  assert.ok(Math.abs(deriv(dAbs, -2).b + 1) < EPS);
});
