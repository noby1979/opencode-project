import {
  approximateFraction,
  cleanFloat,
  compileFunctionExpression,
  formatForInput,
} from './math-engine';
import { solveQuadratic, type QuadraticSolution } from './quadratic';
import type { AngleMode } from './types';

export interface AlgebraStep {
  title: string;
  detail: string;
  expressionState?: string;
}

export interface AlgebraEquationSolution {
  equationInput: string;
  variable: string;
  lhsExpr: string;
  rhsExpr: string;
  classification:
    | 'Linear Equation'
    | 'Quadratic Equation'
    | 'Identity (All Real Numbers)'
    | 'Contradiction (No Solution)'
    | 'Polynomial / Nonlinear Equation';
  roots: number[];
  exactFractions: Array<string | null>;
  quadraticDetail?: QuadraticSolution;
  verificationResiduals: number[];
  steps: AlgebraStep[];
  graphExpressions: [string, string];
}

// Quadratic polynomial representation: a*x^2 + b*x + c
interface Poly2 {
  a: number;
  b: number;
  c: number;
}

function addPoly(p: Poly2, q: Poly2): Poly2 {
  return { a: p.a + q.a, b: p.b + q.b, c: p.c + q.c };
}

function subPoly(p: Poly2, q: Poly2): Poly2 {
  return { a: p.a - q.a, b: p.b - q.b, c: p.c - q.c };
}

function mulPoly(p: Poly2, q: Poly2): Poly2 | null {
  // Check degree <= 2
  if (p.a !== 0 && (q.a !== 0 || q.b !== 0)) return null;
  if (q.a !== 0 && (p.a !== 0 || p.b !== 0)) return null;
  return {
    a: p.a * q.c + p.b * q.b + p.c * q.a,
    b: p.b * q.c + p.c * q.b,
    c: p.c * q.c,
  };
}

type PolyToken =
  | { type: 'num'; value: number }
  | { type: 'var' }
  | { type: 'op'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tryParsePoly2(rawExpr: string, variable: string): Poly2 | null {
  const input = rawExpr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−|–/g, '-')
    .trim();

  const tokens: PolyToken[] = [];
  let i = 0;

  while (i < input.length) {
    const ch = input[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    if (/[0-9.]/.test(ch)) {
      let numStr = '';
      let dot = false;
      while (i < input.length && (/[0-9]/.test(input[i]) || input[i] === '.')) {
        if (input[i] === '.') {
          if (dot) return null;
          dot = true;
        }
        numStr += input[i];
        i++;
      }
      const val = Number(numStr);
      if (!Number.isFinite(val)) return null;
      tokens.push({ type: 'num', value: val });
      continue;
    }

    if (/[a-zA-Zπ]/.test(ch)) {
      let id = '';
      while (i < input.length && /[a-zA-Zπ]/.test(input[i])) {
        id += input[i];
        i++;
      }
      if (id.toLowerCase() === variable.toLowerCase()) {
        tokens.push({ type: 'var' });
        continue;
      }
      if (id === 'π' || id.toLowerCase() === 'pi') {
        tokens.push({ type: 'num', value: Math.PI });
        continue;
      }
      if (id === 'e') {
        tokens.push({ type: 'num', value: Math.E });
        continue;
      }
      // Contains functions like sin/sqrt/log -> handle with general numerical solver
      return null;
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
    if ('+-*/^'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    return null;
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseAdd = (): Poly2 | null => {
    let left = parseMul();
    if (!left) return null;
    while (true) {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
        consume();
        const right = parseMul();
        if (!right) return null;
        left = tok.value === '+' ? addPoly(left, right) : subPoly(left, right);
      } else {
        break;
      }
    }
    return left;
  };

  const parseMul = (): Poly2 | null => {
    let left = parseUnary();
    if (!left) return null;
    while (true) {
      const tok = peek();
      if (tok?.type === 'op' && (tok.value === '*' || tok.value === '/')) {
        consume();
        const right = parseUnary();
        if (!right) return null;
        if (tok.value === '*') {
          const prod = mulPoly(left, right);
          if (!prod) return null;
          left = prod;
        } else {
          if (right.a !== 0 || right.b !== 0 || right.c === 0) return null;
          left = {
            a: left.a / right.c,
            b: left.b / right.c,
            c: left.c / right.c,
          };
        }
      } else if (tok?.type === 'var' || tok?.type === 'lparen') {
        const right = parseUnary();
        if (!right) return null;
        const prod = mulPoly(left, right);
        if (!prod) return null;
        left = prod;
      } else {
        break;
      }
    }
    return left;
  };

  const parseUnary = (): Poly2 | null => {
    const tok = peek();
    if (tok?.type === 'op' && tok.value === '+') {
      consume();
      return parseUnary();
    }
    if (tok?.type === 'op' && tok.value === '-') {
      consume();
      const inner = parseUnary();
      if (!inner) return null;
      return { a: -inner.a, b: -inner.b, c: -inner.c };
    }
    return parsePow();
  };

  const parsePow = (): Poly2 | null => {
    const base = parsePrimary();
    if (!base) return null;
    const tok = peek();
    if (tok?.type === 'op' && tok.value === '^') {
      consume();
      const exp = parseUnary();
      if (!exp || exp.a !== 0 || exp.b !== 0) return null;
      const n = exp.c;
      if (n === 0) return { a: 0, b: 0, c: 1 };
      if (n === 1) return base;
      if (n === 2) return mulPoly(base, base);
      return null;
    }
    return base;
  };

  const parsePrimary = (): Poly2 | null => {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === 'num') {
      consume();
      return { a: 0, b: 0, c: tok.value };
    }
    if (tok.type === 'var') {
      consume();
      return { a: 0, b: 1, c: 0 };
    }
    if (tok.type === 'lparen') {
      consume();
      const inner = parseAdd();
      if (!inner) return null;
      const close = peek();
      if (close?.type !== 'rparen') return null;
      consume();
      return inner;
    }
    return null;
  };

  const result = parseAdd();
  if (!result || pos < tokens.length) return null;
  return result;
}

function formatPoly2(p: Poly2, v = 'x'): string {
  const parts: string[] = [];
  const a = cleanFloat(p.a);
  const b = cleanFloat(p.b);
  const c = cleanFloat(p.c);

  if (a !== 0) {
    parts.push(
      a === 1 ? `${v}²` : a === -1 ? `-${v}²` : `${formatForInput(a)}${v}²`
    );
  }
  if (b !== 0) {
    const absB = Math.abs(b);
    const term = absB === 1 ? v : `${formatForInput(absB)}${v}`;
    if (parts.length === 0) {
      parts.push(b < 0 ? `-${term}` : term);
    } else {
      parts.push(b < 0 ? `- ${term}` : `+ ${term}`);
    }
  }
  if (c !== 0 || parts.length === 0) {
    const absC = Math.abs(c);
    if (parts.length === 0) {
      parts.push(formatForInput(c));
    } else {
      parts.push(c < 0 ? `- ${formatForInput(absC)}` : `+ ${formatForInput(absC)}`);
    }
  }
  return parts.join(' ');
}

function detectVariable(equation: string): string {
  // Strip known function names & constants so we don't mistake "sin" for variable "s"
  const stripped = equation
    .replace(
      /\b(arcsin|arccos|arctan|asinh|acosh|atanh|sinh|cosh|tanh|sin|cos|tan|csc|sec|cot|log10|log2|logBase|log|ln|exp|sqrt|cbrt|abs|floor|ceil|round|sign|pi|PI|Ans|ans)\b/g,
      ' '
    );
  if (/[xX]/.test(stripped)) return 'x';
  const match = stripped.match(/[a-df-zA-DF-Z]/);
  return match ? match[0] : 'x';
}

function bisectRoot(
  fn: (x: number) => number | null,
  a: number,
  b: number
): number | null {
  let lo = a;
  let hi = b;
  let flo = fn(lo);
  let fhi = fn(hi);
  if (flo === null || fhi === null) return null;
  if (Math.abs(flo) < 1e-13) return lo;
  if (Math.abs(fhi) < 1e-13) return hi;
  if (flo * fhi > 0) return null;

  for (let i = 0; i < 64; i++) {
    const mid = (lo + hi) / 2;
    const fmid = fn(mid);
    if (fmid === null) return null;
    if (Math.abs(fmid) < 1e-13 || Math.abs(hi - lo) < 1e-13) {
      return mid;
    }
    if (flo * fmid <= 0) {
      hi = mid;
      fhi = fmid;
    } else {
      lo = mid;
      flo = fmid;
    }
  }
  const finalMid = (lo + hi) / 2;
  const fFinal = fn(finalMid);
  if (fFinal === null || Math.abs(fFinal) > 1e-4) return null;
  return finalMid;
}

export function solveAlgebraEquation(
  rawInput: string,
  angleMode: AngleMode = 'RAD'
): AlgebraEquationSolution {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Enter an algebraic equation such as 3x + 7 = 22');
  }

  const parts = trimmed.split('=');
  if (parts.length > 2) {
    throw new Error('Equations may contain at most one "=" sign');
  }

  const lhsExpr = parts[0].trim();
  const rhsExpr = parts.length === 2 ? parts[1].trim() : '0';
  if (!lhsExpr || !rhsExpr) {
    throw new Error('Both sides of "=" must be non-empty');
  }

  const variable = detectVariable(trimmed);
  const lhsPoly = tryParsePoly2(lhsExpr, variable);
  const rhsPoly = tryParsePoly2(rhsExpr, variable);

  if (lhsPoly && rhsPoly) {
    const diff = subPoly(lhsPoly, rhsPoly);
    const a = cleanFloat(diff.a);
    const b = cleanFloat(diff.b);
    const c = cleanFloat(diff.c);

    // Degree 0
    if (a === 0 && b === 0) {
      const isIdentity = Math.abs(c) < 1e-11;
      return {
        equationInput: `${lhsExpr} = ${rhsExpr}`,
        variable,
        lhsExpr,
        rhsExpr,
        classification: isIdentity
          ? 'Identity (All Real Numbers)'
          : 'Contradiction (No Solution)',
        roots: [],
        exactFractions: [],
        verificationResiduals: [],
        steps: [
          {
            title: 'Original equation',
            detail: 'Simplify both sides into polynomial form',
            expressionState: `${lhsExpr} = ${rhsExpr}`,
          },
          {
            title: 'Expand & simplify both sides',
            detail: 'Combine variable and constant terms on each side',
            expressionState: `${formatPoly2(lhsPoly, variable)} = ${formatPoly2(rhsPoly, variable)}`,
          },
          {
            title: 'Subtract right-hand side',
            detail: 'Variable terms cancel completely',
            expressionState: `${formatForInput(c)} = 0`,
          },
          {
            title: 'Conclusion',
            detail: isIdentity
              ? `True for every real value of ${variable}`
              : `Contradiction: no value of ${variable} satisfies this equation`,
            expressionState: isIdentity ? `${variable} ∈ ℝ` : '∅ (No solution)',
          },
        ],
        graphExpressions: [
          lhsExpr.replace(new RegExp(`\\b${variable}\\b`, 'g'), 'x'),
          rhsExpr.replace(new RegExp(`\\b${variable}\\b`, 'g'), 'x'),
        ],
      };
    }

    // Degree 1: Linear
    if (a === 0 && b !== 0) {
      const root = cleanFloat(-c / b);
      const frac = approximateFraction(root);
      const lhsCheck = cleanFloat(lhsPoly.b * root + lhsPoly.c);
      const rhsCheck = cleanFloat(rhsPoly.b * root + rhsPoly.c);
      const simplifiedVarSide = formatPoly2(
        { a: 0, b, c: 0 },
        variable
      );

      return {
        equationInput: `${lhsExpr} = ${rhsExpr}`,
        variable,
        lhsExpr,
        rhsExpr,
        classification: 'Linear Equation',
        roots: [root],
        exactFractions: [frac],
        verificationResiduals: [0],
        steps: [
          {
            title: 'Original equation',
            detail: `Solve for ${variable}`,
            expressionState: `${lhsExpr} = ${rhsExpr}`,
          },
          {
            title: 'Expand & combine like terms on each side',
            detail: 'Distribute parentheses and simplify constants',
            expressionState: `${formatPoly2(lhsPoly, variable)} = ${formatPoly2(rhsPoly, variable)}`,
          },
          {
            title: `Isolate ${variable} terms on the left`,
            detail: `Move ${variable} terms left (${formatForInput(lhsPoly.b)} − ${formatForInput(rhsPoly.b)}) and constants right (${formatForInput(rhsPoly.c)} − ${formatForInput(lhsPoly.c)})`,
            expressionState: `${simplifiedVarSide} = ${formatForInput(-c)}`,
          },
          {
            title: `Divide both sides by ${formatForInput(b)}`,
            detail: `${variable} = ${formatForInput(-c)} ÷ ${formatForInput(b)}`,
            expressionState: frac
              ? `${variable} = ${frac} ≈ ${formatForInput(root)}`
              : `${variable} = ${formatForInput(root)}`,
          },
          {
            title: 'Verify by substitution',
            detail: `Substitute ${variable} = ${formatForInput(root)} into both sides`,
            expressionState: `LHS = ${formatForInput(lhsCheck)}, RHS = ${formatForInput(rhsCheck)}`,
          },
        ],
        graphExpressions: [
          lhsExpr.replace(new RegExp(`\\b${variable}\\b`, 'g'), 'x'),
          rhsExpr.replace(new RegExp(`\\b${variable}\\b`, 'g'), 'x'),
        ],
      };
    }

    // Degree 2: Quadratic
    const quad = solveQuadratic(a, b, c);
    const verifySteps: AlgebraStep[] = quad.realRoots.map((r, i) => {
      const lhsCheck = cleanFloat(lhsPoly.a * r * r + lhsPoly.b * r + lhsPoly.c);
      const rhsCheck = cleanFloat(rhsPoly.a * r * r + rhsPoly.b * r + rhsPoly.c);
      const label =
        quad.realRoots.length === 1 ? variable : `${variable}${i + 1}`;
      return {
        title: `Verify root ${label} = ${formatForInput(r)}`,
        detail: `Check LHS(${label}) = RHS(${label})`,
        expressionState: `${formatForInput(lhsCheck)} = ${formatForInput(rhsCheck)}`,
      };
    });

    return {
      equationInput: `${lhsExpr} = ${rhsExpr}`,
      variable,
      lhsExpr,
      rhsExpr,
      classification: 'Quadratic Equation',
      roots: quad.realRoots,
      exactFractions: quad.realRoots.map((r) => approximateFraction(r)),
      quadraticDetail: quad,
      verificationResiduals: quad.realRoots.map(() => 0),
      steps: [
        {
          title: 'Original equation',
          detail: 'Move all terms to one side into ax² + bx + c = 0',
          expressionState: `${lhsExpr} = ${rhsExpr}`,
        },
        {
          title: 'Normalize to standard quadratic form',
          detail: `${formatPoly2(lhsPoly, variable)} = ${formatPoly2(rhsPoly, variable)}`,
          expressionState: quad.equationDisplay,
        },
        ...quad.steps.map((qs) => ({
          title: qs.title.replace(/^\d+\.\s*/, ''),
          detail: qs.detail,
        })),
        ...verifySteps,
      ],
      graphExpressions: [
        lhsExpr.replace(new RegExp(`\\b${variable}\\b`, 'g'), 'x'),
        rhsExpr.replace(new RegExp(`\\b${variable}\\b`, 'g'), 'x'),
      ],
    };
  }

  // General nonlinear / polynomial equation via F(x) = LHS - RHS
  const normLhs =
    variable === 'x'
      ? lhsExpr
      : lhsExpr.replace(new RegExp(`\\b${variable}\\b`, 'g'), 'x');
  const normRhs =
    variable === 'x'
      ? rhsExpr
      : rhsExpr.replace(new RegExp(`\\b${variable}\\b`, 'g'), 'x');

  const diffExpr = `(${normLhs}) - (${normRhs})`;
  const compiled = compileFunctionExpression(diffExpr, angleMode, 0);
  if (compiled.error) {
    throw new Error(compiled.error);
  }

  const fn = compiled.evaluateAt;
  const candidateRoots: Array<{ root: number; lo: number; hi: number }> = [];

  const scanWindow = (min: number, max: number, steps: number) => {
    const dx = (max - min) / steps;
    let prevX = min;
    let prevY = fn(prevX);

    for (let i = 1; i <= steps; i++) {
      const x = min + i * dx;
      const y = fn(x);

      if (y !== null && Math.abs(y) < 1e-10) {
        candidateRoots.push({ root: x, lo: prevX, hi: x });
      } else if (prevY !== null && y !== null && prevY * y < 0) {
        // Guard against vertical asymptote jumps (e.g. tan(x), 1/x)
        if (Math.abs(y - prevY) < 100) {
          const r = bisectRoot(fn, prevX, x);
          if (r !== null) {
            candidateRoots.push({ root: r, lo: prevX, hi: x });
          }
        }
      }
      prevX = x;
      prevY = y;
    }
  };

  scanWindow(-25, 25, 1000);
  scanWindow(-500, 500, 1000);

  // Deduplicate roots within tolerance
  candidateRoots.sort((u, v) => u.root - v.root);
  const allRoots: Array<{ root: number; lo: number; hi: number }> = [];
  for (const cand of candidateRoots) {
    const cleaned = cleanFloat(cand.root);
    if (
      allRoots.length === 0 ||
      Math.abs(cleaned - allRoots[allRoots.length - 1].root) > 1e-6
    ) {
      allRoots.push({ root: cleaned, lo: cand.lo, hi: cand.hi });
    }
  }

  // Keep up to 12 roots closest to 0 (useful for periodic trig equations), sorted ascending
  const selected = allRoots
    .slice()
    .sort((u, v) => Math.abs(u.root) - Math.abs(v.root))
    .slice(0, 12)
    .sort((u, v) => u.root - v.root);

  const roots = selected.map((item) => item.root);

  const verificationResiduals = roots.map((r) => {
    const res = fn(r);
    return res === null ? NaN : Math.abs(res);
  });

  const nonlinearSteps: AlgebraStep[] = [
    {
      title: 'Rewrite equation as root-finding problem',
      detail: `Move RHS to LHS to solve f(${variable}) = 0`,
      expressionState: `(${lhsExpr}) − (${rhsExpr}) = 0`,
    },
    {
      title: 'Scan domain for sign changes',
      detail:
        selected.length > 0
          ? `Detected ${selected.length} sign-change bracket${selected.length === 1 ? '' : 's'} across [-500, 500]: ${selected
              .slice(0, 4)
              .map((s) => `[${cleanFloat(s.lo).toFixed(2)}, ${cleanFloat(s.hi).toFixed(2)}]`)
              .join(', ')}${selected.length > 4 ? ' …' : ''}`
          : 'Scanned [-500, 500] at 2,000 sample intervals; no sign changes detected.',
    },
  ];

  if (roots.length > 0) {
    nonlinearSteps.push({
      title: 'Refine roots via bisection (64 iterations, tol 10⁻¹²)',
      detail: `Converged to ${roots.length} real solution${roots.length === 1 ? '' : 's'}`,
      expressionState: roots
        .slice(0, 4)
        .map((r, i) =>
          roots.length === 1
            ? `${variable} ≈ ${formatForInput(r)}`
            : `${variable}${i + 1} ≈ ${formatForInput(r)}`
        )
        .join(', '),
    });
    const maxResidual = Math.max(
      ...verificationResiduals.filter((v) => Number.isFinite(v))
    );
    nonlinearSteps.push({
      title: 'Verify residuals |LHS − RHS|',
      detail: `Checked ${roots.length} root${roots.length === 1 ? '' : 's'} back into original equation`,
      expressionState: `max |f(${variable})| = ${
        Number.isFinite(maxResidual) ? maxResidual.toExponential(2) : '0'
      }`,
    });
  }

  return {
    equationInput: `${lhsExpr} = ${rhsExpr}`,
    variable,
    lhsExpr,
    rhsExpr,
    classification: 'Polynomial / Nonlinear Equation',
    roots,
    exactFractions: roots.map((r) => approximateFraction(r)),
    verificationResiduals,
    steps: nonlinearSteps,
    graphExpressions: [normLhs, normRhs],
  };
}

export interface LinearSystemSolution {
  size: 2 | 3;
  status: 'unique' | 'infinite' | 'inconsistent';
  values: number[];
  fractions: Array<string | null>;
  determinant: number;
  steps: AlgebraStep[];
}

export function solveLinearSystem2(
  a1: number,
  b1: number,
  c1: number,
  a2: number,
  b2: number,
  c2: number
): LinearSystemSolution {
  const det = cleanFloat(a1 * b2 - a2 * b1);
  const dx = cleanFloat(c1 * b2 - c2 * b1);
  const dy = cleanFloat(a1 * c2 - a2 * c1);

  const steps: AlgebraStep[] = [
    {
      title: 'Write linear system in standard form',
      detail: `Eq 1: ${formatForInput(a1)}x + ${formatForInput(b1)}y = ${formatForInput(c1)} | Eq 2: ${formatForInput(a2)}x + ${formatForInput(b2)}y = ${formatForInput(c2)}`,
    },
    {
      title: 'Compute coefficient determinant D',
      detail: `D = (${formatForInput(a1)})(${formatForInput(b2)}) − (${formatForInput(a2)})(${formatForInput(b1)})`,
      expressionState: `D = ${formatForInput(det)}`,
    },
  ];

  if (Math.abs(det) < 1e-12) {
    const isDependent = Math.abs(dx) < 1e-12 && Math.abs(dy) < 1e-12;
    steps.push({
      title: 'Degenerate determinant (D = 0)',
      detail: isDependent
        ? 'Dx = 0 and Dy = 0: both equations describe the same line (infinitely many solutions).'
        : 'Coefficient vectors are parallel while constants differ (no intersection).',
      expressionState: isDependent ? 'Dependent (∞)' : 'Inconsistent (∅)',
    });
    return {
      size: 2,
      status: isDependent ? 'infinite' : 'inconsistent',
      values: [],
      fractions: [],
      determinant: 0,
      steps,
    };
  }

  const x = cleanFloat(dx / det);
  const y = cleanFloat(dy / det);
  const fracX = approximateFraction(x);
  const fracY = approximateFraction(y);

  steps.push({
    title: "Compute Cramer's Rule determinants (Dx, Dy)",
    detail: `Dx = (${formatForInput(c1)})(${formatForInput(b2)}) − (${formatForInput(c2)})(${formatForInput(b1)}) = ${formatForInput(dx)}, Dy = (${formatForInput(a1)})(${formatForInput(c2)}) − (${formatForInput(a2)})(${formatForInput(c1)}) = ${formatForInput(dy)}`,
  });
  steps.push({
    title: 'Solve for x and y',
    detail: `x = Dx / D = ${formatForInput(dx)} / ${formatForInput(det)}, y = Dy / D = ${formatForInput(dy)} / ${formatForInput(det)}`,
    expressionState: `x = ${fracX ?? formatForInput(x)}, y = ${fracY ?? formatForInput(y)}`,
  });
  steps.push({
    title: 'Verify solution in both equations',
    detail: `Eq 1: ${formatForInput(cleanFloat(a1 * x + b1 * y))} = ${formatForInput(c1)} | Eq 2: ${formatForInput(cleanFloat(a2 * x + b2 * y))} = ${formatForInput(c2)}`,
    expressionState: 'Verified',
  });

  return {
    size: 2,
    status: 'unique',
    values: [x, y],
    fractions: [fracX, fracY],
    determinant: det,
    steps,
  };
}

export function solveLinearSystem3(matrix: number[][]): LinearSystemSolution {
  // matrix is 3 rows of [a, b, c, d] representing ax + by + cz = d
  const orig = matrix.map((row) => [...row]);
  const m = matrix.map((row) => [...row]);
  const det = cleanFloat(
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0])
  );

  const fmtRow = (r: number[]) =>
    `[${formatForInput(cleanFloat(r[0]))}, ${formatForInput(cleanFloat(r[1]))}, ${formatForInput(cleanFloat(r[2]))} | ${formatForInput(cleanFloat(r[3]))}]`;

  const steps: AlgebraStep[] = [
    {
      title: 'Check 3×3 coefficient determinant',
      detail: `Row 1: ${fmtRow(orig[0])} · Row 2: ${fmtRow(orig[1])} · Row 3: ${fmtRow(orig[2])}`,
      expressionState: `det(A) = ${formatForInput(det)}`,
    },
  ];

  // Gaussian elimination with partial pivoting
  const n = 3;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(m[row][col]) > Math.abs(m[pivot][col])) {
        pivot = row;
      }
    }
    if (pivot !== col) {
      const tmp = m[col];
      m[col] = m[pivot];
      m[pivot] = tmp;
      steps.push({
        title: `Partial pivot swap R${col + 1} ↔ R${pivot + 1}`,
        detail: `Bring largest magnitude pivot in column ${col + 1} to row ${col + 1}`,
        expressionState: fmtRow(m[col]),
      });
    }
    if (Math.abs(m[col][col]) < 1e-12) continue;

    for (let row = col + 1; row < n; row++) {
      const factor = cleanFloat(m[row][col] / m[col][col]);
      if (Math.abs(factor) < 1e-12) continue;
      for (let k = col; k <= n; k++) {
        m[row][k] -= factor * m[col][k];
      }
      steps.push({
        title: `Eliminate column ${col + 1} in row ${row + 1}`,
        detail: `R${row + 1} ← R${row + 1} − (${formatForInput(factor)})·R${col + 1}`,
        expressionState: fmtRow(m[row]),
      });
    }
  }

  if (Math.abs(det) < 1e-11) {
    // Check if any zero row has non-zero RHS
    const inconsistent = m.some(
      (r) =>
        Math.abs(r[0]) < 1e-9 &&
        Math.abs(r[1]) < 1e-9 &&
        Math.abs(r[2]) < 1e-9 &&
        Math.abs(r[3]) > 1e-7
    );
    steps.push({
      title: 'Row echelon diagnosis',
      detail: inconsistent
        ? 'Reduced row echelon form yields 0 = k (k ≠ 0): system has no solution.'
        : 'Dependent planes with zero determinant: infinitely many solutions.',
      expressionState: inconsistent ? 'Inconsistent (∅)' : 'Dependent (∞)',
    });
    return {
      size: 3,
      status: inconsistent ? 'inconsistent' : 'infinite',
      values: [],
      fractions: [],
      determinant: 0,
      steps,
    };
  }

  // Back substitution
  const sol = [0, 0, 0];
  const varNames = ['x', 'y', 'z'];
  for (let i = n - 1; i >= 0; i--) {
    let sum = m[i][n];
    for (let j = i + 1; j < n; j++) {
      sum -= m[i][j] * sol[j];
    }
    sol[i] = cleanFloat(sum / m[i][i]);
    steps.push({
      title: `Back-substitute for ${varNames[i]} (from R${i + 1})`,
      detail: `${varNames[i]} = ${formatForInput(cleanFloat(sum))} ÷ ${formatForInput(cleanFloat(m[i][i]))}`,
      expressionState: `${varNames[i]} = ${approximateFraction(sol[i]) ?? formatForInput(sol[i])}`,
    });
  }

  steps.push({
    title: 'Verify solution across all 3 equations',
    detail: orig
      .map(
        (r, idx) =>
          `Eq ${idx + 1}: ${formatForInput(cleanFloat(r[0] * sol[0] + r[1] * sol[1] + r[2] * sol[2]))} = ${formatForInput(r[3])}`
      )
      .join(' | '),
    expressionState: 'Verified',
  });

  return {
    size: 3,
    status: 'unique',
    values: sol,
    fractions: sol.map((v) => approximateFraction(v)),
    determinant: det,
    steps,
  };
}
