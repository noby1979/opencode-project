// Regression tests for the symbolic calculus engine.
// Run with: node --test  (Node's built-in test runner + TypeScript type stripping)

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  symbolicDerivative,
  indefiniteIntegral,
  definiteIntegralNumeric,
  computeLimit,
  taylorSeries,
  nthSymbolicDerivative,
  parseSymbolic,
  evalNumeric,
  renderSym,
  simplify,
  verifyAntiderivative,
} from './symbolic-calculus.ts';

const numericDerivativeCheck = (
  raw: string,
  x0: number,
  tol = 1e-5
): number => {
  const d = symbolicDerivative(raw, 'x', 'RAD');
  assert.equal(d.ok, true, `derivative should parse: ${raw}`);
  if (!d.ok) throw new Error('unreachable');
  const v = evalNumeric(d.node, 'x', x0);
  assert.notEqual(v, null);
  return v as number;
};

test('symbolic differentiation: power rule', () => {
  const d = symbolicDerivative('x^3 - 3*x + 2', 'x', 'RAD');
  assert.equal(d.ok, true);
  if (d.ok) assert.equal(d.expr, '3*x^2 - 3');
});

test('symbolic differentiation: product + chain rule', () => {
  // d/dx [x^3 sin x] = 3x^2 sin x + x^3 cos x
  const v = numericDerivativeCheck('x^3*sin(x)', 0.7);
  const expected = 3 * 0.7 ** 2 * Math.sin(0.7) + 0.7 ** 3 * Math.cos(0.7);
  assert.ok(Math.abs(v - expected) < 1e-5, `${v} vs ${expected}`);
});

test('nth symbolic derivative', () => {
  const parsed = parseSymbolic('x^4', 'x', 'RAD');
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const d2 = simplify(nthSymbolicDerivative(parsed.node, 'x', 2));
  assert.equal(renderSym(d2), '12*x^2');
});

test('sdiv cancels common factors', () => {
  const p = parseSymbolic('x*cos(x^2)/x', 'x', 'RAD');
  assert.equal(p.ok, true);
  if (!p.ok) return;
  assert.equal(renderSym(simplify(p.node)), 'cos(x^2)');
});

test('symbolic integration: power rule', () => {
  const r = indefiniteIntegral('x^2', 'x', 'RAD');
  assert.equal(r.status, 'exact');
  assert.ok(r.expr?.includes('x^3'));
});

test('symbolic integration: u-substitution (x*cos(x^2))', () => {
  const r = indefiniteIntegral('x*cos(x^2)', 'x', 'RAD');
  assert.equal(r.status, 'exact', r.error ?? '');
  // antiderivative F must satisfy F\' = f numerically
  const f = parseSymbolic('x*cos(x^2)', 'x', 'RAD');
  assert.equal(f.ok, true);
  if (f.ok && r.antiderivative) {
    assert.ok(verifyAntiderivative(f.node, r.antiderivative, 'x'));
  }
});

test('symbolic integration: u-substitution (2x*cos(x^2))', () => {
  const r = indefiniteIntegral('2x*cos(x^2)', 'x', 'RAD');
  assert.equal(r.status, 'exact', r.error ?? '');
});

test('symbolic integration: sin(x)*cos(x)', () => {
  const r = indefiniteIntegral('sin(x)*cos(x)', 'x', 'RAD');
  assert.equal(r.status, 'exact', r.error ?? '');
});

test('symbolic integration: u\'/u -> ln|u|', () => {
  const r = indefiniteIntegral('(2x+3)/(x^2+3x)', 'x', 'RAD');
  assert.equal(r.status, 'exact', r.error ?? '');
});

test('symbolic integration: reciprocal -> ln', () => {
  const r = indefiniteIntegral('1/x', 'x', 'RAD');
  assert.equal(r.status, 'exact');
  assert.ok(r.expr?.includes('ln'));
});

test('definite integral numeric (Simpson)', () => {
  // ∫_0^π sin x dx = 2
  const r = definiteIntegralNumeric((x) => Math.sin(x), 0, Math.PI, 'simpson', 200);
  assert.ok(Math.abs(r.value - 2) < 1e-6, `${r.value}`);
});

test('definite integral numeric (trapezoid)', () => {
  // ∫_0^1 x^2 dx = 1/3
  const r = definiteIntegralNumeric((x) => x * x, 0, 1, 'trapezoid', 1000);
  assert.ok(Math.abs(r.value - 1 / 3) < 1e-4, `${r.value}`);
});

test('definite integral reversed bounds', () => {
  const fwd = definiteIntegralNumeric((x) => x, 0, 2, 'simpson', 100).value;
  const rev = definiteIntegralNumeric((x) => x, 2, 0, 'simpson', 100).value;
  assert.ok(Math.abs(fwd + rev) < 1e-9);
});

test('limits: two-sided', () => {
  // lim x→0 sin(x)/x = 1
  const parsed = parseSymbolic('sin(x)/x', 'x', 'RAD');
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;
  const fn = (x: number) => evalNumeric(parsed.node, 'x', x);
  const r = computeLimit(fn, 0, 'two-sided');
  assert.ok(r.value !== null && Math.abs(r.value - 1) < 1e-3, `${r.value}`);
});

test('limits: one-sided', () => {
  const r = computeLimit((x) => 1 / x, 0, 'right');
  assert.equal(r.display, '∞');
});

test('taylor series: sin(x)', () => {
  const r = taylorSeries('sin(x)', 'x', 0, 5, 'RAD');
  assert.equal(r.ok, true);
  if (r.ok) {
    const coeffs = r.result.coefficients;
    assert.ok(Math.abs(coeffs[1] - 1) < 1e-6);
    assert.ok(Math.abs(coeffs[3] + 1 / 6) < 1e-6);
    assert.ok(Math.abs(coeffs[5] - 1 / 120) < 1e-6);
  }
});

test('taylor series: exact polynomial', () => {
  const r = taylorSeries('x^2 + 3x + 1', 'x', 0, 4, 'RAD');
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.result.exact, true);
});

test('Maclaurin vs centered expansion', () => {
  const r = taylorSeries('exp(x)', 'x', 0, 3, 'RAD');
  assert.equal(r.ok, true);
  if (r.ok) {
    // e^x ≈ 1 + x + x²/2 + x³/6 ; evaluate numerically at x=0.1
    const p = evalNumeric(r.result.poly, 'x', 0.1);
    assert.ok(p !== null && Math.abs((p as number) - Math.exp(0.1)) < 1e-3);
  }
});
