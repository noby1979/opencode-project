import { cleanFloat, compileFunctionExpression, formatForInput } from './math-engine';
import type { AngleMode } from './types';

export interface AdvancedStep {
  title: string;
  detail: string;
  expressionState?: string;
}

// ============================================================================
// 1. CALCULUS LAB (Derivatives, Definite Integrals, Tangent & Taylor Series)
// ============================================================================

export interface CalculusResult {
  fx0: number | null;
  df1: number | null;
  df2: number | null;
  tangentExpr: string | null;
  integral: number | null;
  taylorExpr: string | null;
  taylorTerms: Array<{ order: number; coeff: number; derivativeVal: number }>;
  steps: AdvancedStep[];
  error: string | null;
}

function simpsonStep(f: (x: number) => number | null, a: number, b: number): number | null {
  const m = 0.5 * (a + b);
  const fa = f(a);
  const fm = f(m);
  const fb = f(b);
  if (fa === null || fm === null || fb === null) return null;
  return ((b - a) / 6) * (fa + 4 * fm + fb);
}

function adaptiveSimpson(
  f: (x: number) => number | null,
  a: number,
  b: number,
  eps: number,
  whole: number,
  depth: number
): number | null {
  const m = 0.5 * (a + b);
  const left = simpsonStep(f, a, m);
  const right = simpsonStep(f, m, b);
  if (left === null || right === null) return null;
  const delta = left + right - whole;
  if (depth <= 0 || Math.abs(delta) <= 15 * eps) {
    return left + right + delta / 15;
  }
  const lRes = adaptiveSimpson(f, a, m, eps * 0.5, left, depth - 1);
  const rRes = adaptiveSimpson(f, m, b, eps * 0.5, right, depth - 1);
  if (lRes === null || rRes === null) return null;
  return lRes + rRes;
}

function binomialCoeff(n: number, k: number): number {
  let res = 1;
  for (let i = 1; i <= k; i++) {
    res = (res * (n - i + 1)) / i;
  }
  return res;
}

function nthDerivative(f: (x: number) => number | null, x0: number, n: number): number | null {
  if (n === 0) return f(x0);
  if (n === 1) {
    const h = 1e-4;
    const f2p = f(x0 + 2 * h);
    const f1p = f(x0 + h);
    const f1m = f(x0 - h);
    const f2m = f(x0 - 2 * h);
    if (f2p === null || f1p === null || f1m === null || f2m === null) return null;
    return (-f2p + 8 * f1p - 8 * f1m + f2m) / (12 * h);
  }
  if (n === 2) {
    const h = 1e-3;
    const f2p = f(x0 + 2 * h);
    const f1p = f(x0 + h);
    const f0 = f(x0);
    const f1m = f(x0 - h);
    const f2m = f(x0 - 2 * h);
    if (f2p === null || f1p === null || f0 === null || f1m === null || f2m === null) return null;
    return (-f2p + 16 * f1p - 30 * f0 + 16 * f1m - f2m) / (12 * h * h);
  }

  // Central finite difference for higher orders k >= 3 with balanced step h
  const h = n <= 4 ? 1.5e-2 : 4e-2;
  let sum = 0;
  for (let k = 0; k <= n; k++) {
    const sign = k % 2 === 0 ? 1 : -1;
    const pt = f(x0 + (n / 2 - k) * h);
    if (pt === null) return null;
    sum += sign * binomialCoeff(n, k) * pt;
  }
  return sum / Math.pow(h, n);
}

export function analyzeCalculus(params: {
  expr: string;
  x0: number;
  a: number;
  b: number;
  taylorOrder: number;
  angleMode: AngleMode;
}): CalculusResult {
  const { expr, x0, a, b, taylorOrder, angleMode } = params;
  const compiled = compileFunctionExpression(expr, angleMode);
  if (compiled.error) {
    return {
      fx0: null,
      df1: null,
      df2: null,
      tangentExpr: null,
      integral: null,
      taylorExpr: null,
      taylorTerms: [],
      steps: [],
      error: compiled.error,
    };
  }

  const f = compiled.evaluateAt;
  const fx0Raw = f(x0);
  const fx0 = fx0Raw !== null ? cleanFloat(fx0Raw) : null;
  const df1Raw = nthDerivative(f, x0, 1);
  const df1 = df1Raw !== null && Number.isFinite(df1Raw) ? cleanFloat(df1Raw) : null;
  const df2Raw = nthDerivative(f, x0, 2);
  const df2 = df2Raw !== null && Number.isFinite(df2Raw) ? cleanFloat(df2Raw) : null;

  let tangentExpr: string | null = null;
  if (fx0 !== null && df1 !== null) {
    const intercept = cleanFloat(fx0 - df1 * x0);
    const slopeStr = formatForInput(df1);
    const absInt = formatForInput(Math.abs(intercept));
    if (Math.abs(df1) < 1e-12) {
      tangentExpr = formatForInput(fx0);
    } else if (Math.abs(intercept) < 1e-12) {
      tangentExpr = `${slopeStr}*x`;
    } else {
      tangentExpr = `${slopeStr}*x ${intercept >= 0 ? '+' : '-'} ${absInt}`;
    }
  }

  // Definite integral using composite initial panels + adaptive Simpson
  let integral: number | null = null;
  if (Number.isFinite(a) && Number.isFinite(b)) {
    if (a === b) {
      integral = 0;
    } else {
      const sign = a < b ? 1 : -1;
      const lo = Math.min(a, b);
      const hi = Math.max(a, b);
      const panels = 8;
      const width = (hi - lo) / panels;
      let acc = 0;
      let ok = true;
      for (let i = 0; i < panels; i++) {
        const subA = lo + i * width;
        const subB = subA + width;
        const whole = simpsonStep(f, subA, subB);
        if (whole === null) {
          ok = false;
          break;
        }
        const part = adaptiveSimpson(f, subA, subB, 1e-8 / panels, whole, 10);
        if (part === null) {
          ok = false;
          break;
        }
        acc += part;
      }
      if (ok && Number.isFinite(acc)) {
        integral = cleanFloat(sign * acc);
      }
    }
  }

  // Taylor polynomial around x0
  const maxOrder = Math.max(1, Math.min(6, Math.trunc(taylorOrder)));
  const taylorTerms: Array<{ order: number; coeff: number; derivativeVal: number }> = [];
  let fact = 1;
  const polyParts: string[] = [];
  for (let k = 0; k <= maxOrder; k++) {
    if (k > 1) fact *= k;
    const deriv = nthDerivative(f, x0, k);
    if (deriv === null || !Number.isFinite(deriv)) break;
    const cleanedDeriv = cleanFloat(Math.abs(deriv) < 1e-8 ? 0 : deriv);
    const coeff = cleanFloat(cleanedDeriv / fact);
    taylorTerms.push({ order: k, coeff, derivativeVal: cleanedDeriv });
    if (Math.abs(coeff) > 1e-9) {
      const absC = formatForInput(Math.abs(coeff));
      const signPrefix = polyParts.length === 0 ? (coeff < 0 ? '-' : '') : coeff < 0 ? ' - ' : ' + ';
      const shiftStr =
        x0 === 0
          ? 'x'
          : `(x ${x0 > 0 ? '-' : '+'} ${formatForInput(Math.abs(x0))})`;
      if (k === 0) {
        polyParts.push(`${signPrefix}${absC}`);
      } else if (k === 1) {
        polyParts.push(`${signPrefix}${absC}*${shiftStr}`);
      } else {
        polyParts.push(`${signPrefix}${absC}*${shiftStr}^${k}`);
      }
    }
  }
  const taylorExpr = polyParts.length > 0 ? polyParts.join('') : '0';

  const steps: AdvancedStep[] = [
    {
      title: '1. Evaluate function at x₀',
      detail: `f(${formatForInput(x0)}) in ${angleMode} angle mode`,
      expressionState: fx0 !== null ? `f(${formatForInput(x0)}) = ${formatForInput(fx0)}` : 'Undefined at x₀',
    },
    {
      title: '2. Compute 5-point central derivative',
      detail: "f'(x₀) ≈ [-f(x₀+2h) + 8f(x₀+h) - 8f(x₀-h) + f(x₀-2h)] / (12h)",
      expressionState: df1 !== null ? `f'(${formatForInput(x0)}) ≈ ${formatForInput(df1)}` : 'Derivative undefined',
    },
    {
      title: '3. Compute curvature & tangent line',
      detail: "Second derivative f''(x₀) and point-slope tangent y = f'(x₀)(x - x₀) + f(x₀)",
      expressionState:
        df2 !== null && tangentExpr
          ? `f'' ≈ ${formatForInput(df2)} · y = ${tangentExpr}`
          : 'Unavailable',
    },
    {
      title: `4. Adaptive Simpson definite integral on [${formatForInput(a)}, ${formatForInput(b)}]`,
      detail: 'Subdivide interval into 8 base panels and refine recursively to 10⁻⁸ tolerance',
      expressionState:
        integral !== null
          ? `∫ f(x) dx ≈ ${formatForInput(integral)}`
          : 'Singularity or domain error inside [a, b]',
    },
    {
      title: `5. Taylor polynomial P_${maxOrder}(x) around x₀ = ${formatForInput(x0)}`,
      detail: 'Compute coefficients cₖ = f⁽ᵏ⁾(x₀) / k!',
      expressionState: `P_${maxOrder}(x) = ${taylorExpr}`,
    },
  ];

  return {
    fx0,
    df1,
    df2,
    tangentExpr,
    integral,
    taylorExpr,
    taylorTerms,
    steps,
    error: null,
  };
}

// ============================================================================
// 2. COMPLEX NUMBER ENGINE (a + bi & Polar r∠θ)
// ============================================================================

export type ComplexOp =
  | 'add'
  | 'sub'
  | 'mul'
  | 'div'
  | 'pow'
  | 'sqrt'
  | 'exp'
  | 'ln'
  | 'sin'
  | 'cos'
  | 'conj';

export interface ComplexResult {
  re: number;
  im: number;
  formattedRect: string;
  modulus: number;
  argRad: number;
  argDeg: number;
  conjugateRect: string;
  steps: AdvancedStep[];
  error: string | null;
}

export function formatComplexRect(re: number, im: number): string {
  const r = cleanFloat(Math.abs(re) < 1e-12 ? 0 : re);
  const i = cleanFloat(Math.abs(im) < 1e-12 ? 0 : im);
  if (i === 0) return formatForInput(r);
  const imAbsStr = Math.abs(i) === 1 ? '' : formatForInput(Math.abs(i));
  if (r === 0) return `${i < 0 ? '-' : ''}${imAbsStr}i`;
  return `${formatForInput(r)} ${i >= 0 ? '+' : '-'} ${imAbsStr}i`;
}

export function analyzeComplex(params: {
  a1: number;
  b1: number;
  a2: number;
  b2: number;
  op: ComplexOp;
  powerN: number;
}): ComplexResult {
  const { a1, b1, a2, b2, op, powerN } = params;

  const finish = (re: number, im: number, steps: AdvancedStep[]): ComplexResult => {
    const cr = cleanFloat(re);
    const ci = cleanFloat(im);
    const modulus = cleanFloat(Math.hypot(cr, ci));
    const argRad = cleanFloat(Math.atan2(ci, cr));
    const argDeg = cleanFloat((argRad * 180) / Math.PI);
    return {
      re: cr,
      im: ci,
      formattedRect: formatComplexRect(cr, ci),
      modulus,
      argRad,
      argDeg,
      conjugateRect: formatComplexRect(cr, -ci),
      steps,
      error: null,
    };
  };

  const z1Str = `(${formatComplexRect(a1, b1)})`;
  const z2Str = `(${formatComplexRect(a2, b2)})`;

  switch (op) {
    case 'add': {
      const re = a1 + a2;
      const im = b1 + b2;
      return finish(re, im, [
        { title: 'Group real & imaginary parts', detail: `(${a1} + ${a2}) + (${b1} + ${b2})i`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'sub': {
      const re = a1 - a2;
      const im = b1 - b2;
      return finish(re, im, [
        { title: 'Subtract components', detail: `(${a1} - ${a2}) + (${b1} - ${b2})i`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'mul': {
      const re = a1 * a2 - b1 * b2;
      const im = a1 * b2 + b1 * a2;
      return finish(re, im, [
        { title: 'Expand FOIL product', detail: `${z1Str} · ${z2Str} = (${a1}·${a2} - ${b1}·${b2}) + (${a1}·${b2} + ${b1}·${a2})i`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'div': {
      const denom = a2 * a2 + b2 * b2;
      if (denom === 0) {
        return {
          re: 0,
          im: 0,
          formattedRect: 'Undefined',
          modulus: 0,
          argRad: 0,
          argDeg: 0,
          conjugateRect: 'Undefined',
          steps: [],
          error: 'Cannot divide by complex zero (0 + 0i)',
        };
      }
      const re = (a1 * a2 + b1 * b2) / denom;
      const im = (b1 * a2 - a1 * b2) / denom;
      return finish(re, im, [
        { title: 'Multiply numerator & denominator by conjugate of z₂', detail: `Conjugate: ${formatComplexRect(a2, -b2)}, |z₂|² = ${formatForInput(denom)}` },
        { title: 'Simplify rational parts', detail: `(${formatForInput(a1 * a2 + b1 * b2)} + ${formatForInput(b1 * a2 - a1 * b2)}i) / ${formatForInput(denom)}`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'pow': {
      const r = Math.hypot(a1, b1);
      const theta = Math.atan2(b1, a1);
      if (r === 0 && powerN <= 0) {
        return {
          re: 0, im: 0, formattedRect: 'Undefined', modulus: 0, argRad: 0, argDeg: 0, conjugateRect: 'Undefined',
          steps: [], error: '0^n undefined for n ≤ 0',
        };
      }
      const rn = Math.pow(r, powerN);
      const re = rn * Math.cos(powerN * theta);
      const im = rn * Math.sin(powerN * theta);
      return finish(re, im, [
        { title: "Convert z₁ to Polar (De Moivre's Theorem)", detail: `r = ${formatForInput(r)}, θ = ${formatForInput((theta * 180) / Math.PI)}°` },
        { title: `Raise modulus to ${powerN} & scale angle`, detail: `r^n = ${formatForInput(rn)}, n·θ = ${formatForInput((powerN * theta * 180) / Math.PI)}°`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'sqrt': {
      const r = Math.hypot(a1, b1);
      const theta = Math.atan2(b1, a1);
      const sr = Math.sqrt(r);
      const re = sr * Math.cos(theta / 2);
      const im = sr * Math.sin(theta / 2);
      return finish(re, im, [
        { title: 'Principal complex square root', detail: `√r = ${formatForInput(sr)}, θ/2 = ${formatForInput((theta * 90) / Math.PI)}°`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'exp': {
      const ea = Math.exp(a1);
      const re = ea * Math.cos(b1);
      const im = ea * Math.sin(b1);
      return finish(re, im, [
        { title: "Apply Euler's formula e^(a+bi) = e^a(cos b + i sin b)", detail: `e^${formatForInput(a1)} = ${formatForInput(ea)}`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'ln': {
      const r = Math.hypot(a1, b1);
      if (r === 0) {
        return {
          re: 0, im: 0, formattedRect: 'Undefined', modulus: 0, argRad: 0, argDeg: 0, conjugateRect: 'Undefined',
          steps: [], error: 'ln(0) is undefined',
        };
      }
      const theta = Math.atan2(b1, a1);
      const re = Math.log(r);
      const im = theta;
      return finish(re, im, [
        { title: 'Principal complex logarithm ln(z) = ln|z| + i·arg(z)', detail: `ln(${formatForInput(r)}) + i·(${formatForInput(theta)} rad)`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'sin': {
      const re = Math.sin(a1) * Math.cosh(b1);
      const im = Math.cos(a1) * Math.sinh(b1);
      return finish(re, im, [
        { title: 'Expand sin(a+bi) = sin(a)cosh(b) + i·cos(a)sinh(b)', detail: `a = ${formatForInput(a1)} rad, b = ${formatForInput(b1)}`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'cos': {
      const re = Math.cos(a1) * Math.cosh(b1);
      const im = -Math.sin(a1) * Math.sinh(b1);
      return finish(re, im, [
        { title: 'Expand cos(a+bi) = cos(a)cosh(b) - i·sin(a)sinh(b)', detail: `a = ${formatForInput(a1)} rad, b = ${formatForInput(b1)}`, expressionState: formatComplexRect(re, im) },
      ]);
    }
    case 'conj': {
      return finish(a1, -b1, [
        { title: 'Negate imaginary component', detail: `conj(${z1Str})`, expressionState: formatComplexRect(a1, -b1) },
      ]);
    }
  }
}

// ============================================================================
// 3. MATRIX & LINEAR ALGEBRA LAB (2x2, 3x3, 4x4)
// ============================================================================

export type MatrixSize = 2 | 3 | 4;
export type MatrixBinaryOp = 'none' | 'add' | 'sub' | 'mul';

export interface MatrixAnalysisResult {
  determinant: number;
  trace: number;
  frobeniusNorm: number;
  rank: number;
  transpose: number[][];
  rref: number[][];
  inverse: number[][] | null;
  eigenvalues: string[];
  binaryResult: number[][] | null;
  steps: AdvancedStep[];
}

function cloneMatrix(m: number[][]): number[][] {
  return m.map((row) => row.slice());
}

function computeRrefAndDet(input: number[][]): {
  rref: number[][];
  rank: number;
  det: number;
  pivotSteps: AdvancedStep[];
} {
  const n = input.length;
  const mat = cloneMatrix(input);
  let detSign = 1;
  let detProduct = 1;
  let pivotRow = 0;
  const pivotSteps: AdvancedStep[] = [];

  for (let col = 0; col < n && pivotRow < n; col++) {
    let maxRow = pivotRow;
    let maxVal = Math.abs(mat[pivotRow][col]);
    for (let r = pivotRow + 1; r < n; r++) {
      if (Math.abs(mat[r][col]) > maxVal) {
        maxVal = Math.abs(mat[r][col]);
        maxRow = r;
      }
    }
    if (maxVal < 1e-11) {
      detProduct = 0;
      continue;
    }
    if (maxRow !== pivotRow) {
      const tmp = mat[pivotRow];
      mat[pivotRow] = mat[maxRow];
      mat[maxRow] = tmp;
      detSign *= -1;
      pivotSteps.push({
        title: `Swap row ${pivotRow + 1} ↔ row ${maxRow + 1}`,
        detail: `Select largest pivot |${formatForInput(maxVal)}| in column ${col + 1}`,
      });
    }
    const pivot = mat[pivotRow][col];
    detProduct *= pivot;
    for (let c = col; c < n; c++) {
      mat[pivotRow][c] /= pivot;
    }
    for (let r = 0; r < n; r++) {
      if (r !== pivotRow && Math.abs(mat[r][col]) > 1e-12) {
        const factor = mat[r][col];
        for (let c = col; c < n; c++) {
          mat[r][c] -= factor * mat[pivotRow][c];
        }
      }
    }
    pivotSteps.push({
      title: `Normalize pivot at (${pivotRow + 1}, ${col + 1})`,
      detail: `Divide row ${pivotRow + 1} by ${formatForInput(pivot)} and eliminate column ${col + 1}`,
    });
    pivotRow++;
  }

  // Exact determinant fallback via Gaussian elimination upper-triangular
  const u = cloneMatrix(input);
  let uDet = 1;
  for (let i = 0; i < n; i++) {
    let piv = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(u[r][i]) > Math.abs(u[piv][i])) piv = r;
    }
    if (Math.abs(u[piv][i]) < 1e-11) {
      uDet = 0;
      break;
    }
    if (piv !== i) {
      const t = u[i];
      u[i] = u[piv];
      u[piv] = t;
      uDet *= -1;
    }
    uDet *= u[i][i];
    for (let r = i + 1; r < n; r++) {
      const f = u[r][i] / u[i][i];
      for (let c = i; c < n; c++) u[r][c] -= f * u[i][c];
    }
  }

  const cleanedRref = mat.map((row) =>
    row.map((v) => cleanFloat(Math.abs(v) < 1e-10 ? 0 : v))
  );
  const det = cleanFloat(Math.abs(uDet) < 1e-10 ? 0 : detProduct === 0 ? 0 : detSign * Math.abs(detProduct) === 0 ? 0 : uDet);

  return { rref: cleanedRref, rank: pivotRow, det, pivotSteps };
}

function computeInverse(input: number[][]): number[][] | null {
  const n = input.length;
  const aug = input.map((row, idx) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (idx === j ? 1 : 0)),
  ]);

  for (let i = 0; i < n; i++) {
    let maxRow = i;
    for (let r = i + 1; r < n; r++) {
      if (Math.abs(aug[r][i]) > Math.abs(aug[maxRow][i])) maxRow = r;
    }
    if (Math.abs(aug[maxRow][i]) < 1e-11) return null;
    if (maxRow !== i) {
      const tmp = aug[i];
      aug[i] = aug[maxRow];
      aug[maxRow] = tmp;
    }
    const piv = aug[i][i];
    for (let c = 0; c < 2 * n; c++) aug[i][c] /= piv;
    for (let r = 0; r < n; r++) {
      if (r !== i) {
        const factor = aug[r][i];
        for (let c = 0; c < 2 * n; c++) aug[r][c] -= factor * aug[i][c];
      }
    }
  }

  return aug.map((row) =>
    row.slice(n).map((v) => cleanFloat(Math.abs(v) < 1e-10 ? 0 : v))
  );
}

function qrEigenvalues(input: number[][]): string[] {
  const n = input.length;
  if (n === 2) {
    const tr = input[0][0] + input[1][1];
    const det = input[0][0] * input[1][1] - input[0][1] * input[1][0];
    const disc = tr * tr - 4 * det;
    if (disc >= -1e-11) {
      const s = Math.sqrt(Math.max(0, disc));
      return [
        formatForInput(cleanFloat(0.5 * (tr + s))),
        formatForInput(cleanFloat(0.5 * (tr - s))),
      ];
    }
    const re = 0.5 * tr;
    const im = 0.5 * Math.sqrt(-disc);
    return [formatComplexRect(re, im), formatComplexRect(re, -im)];
  }

  // Real QR iteration (Gram-Schmidt) for 3x3 / 4x4 matrices
  let A = cloneMatrix(input);
  for (let iter = 0; iter < 60; iter++) {
    const Q: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
    const R: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
    for (let j = 0; j < n; j++) {
      const v = A.map((row) => row[j]);
      for (let i = 0; i < j; i++) {
        let dot = 0;
        for (let k = 0; k < n; k++) dot += Q[k][i] * A[k][j];
        R[i][j] = dot;
        for (let k = 0; k < n; k++) v[k] -= dot * Q[k][i];
      }
      const norm = Math.hypot(...v);
      R[j][j] = norm;
      if (norm > 1e-12) {
        for (let k = 0; k < n; k++) Q[k][j] = v[k] / norm;
      }
    }
    // Next A = R * Q
    const nextA: number[][] = Array.from({ length: n }, () => Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        let sum = 0;
        for (let k = 0; k < n; k++) sum += R[i][k] * Q[k][j];
        nextA[i][j] = sum;
      }
    }
    A = nextA;
  }

  // Extract diagonal (and 2x2 complex blocks if subdiagonal != 0)
  const vals: string[] = [];
  let i = 0;
  while (i < n) {
    if (i + 1 < n && Math.abs(A[i + 1][i]) > 1e-4) {
      const tr = A[i][i] + A[i + 1][i + 1];
      const det = A[i][i] * A[i + 1][i + 1] - A[i][i + 1] * A[i + 1][i];
      const disc = tr * tr - 4 * det;
      if (disc < 0) {
        const re = 0.5 * tr;
        const im = 0.5 * Math.sqrt(-disc);
        vals.push(formatComplexRect(re, im), formatComplexRect(re, -im));
      } else {
        const s = Math.sqrt(disc);
        vals.push(formatForInput(cleanFloat(0.5 * (tr + s))), formatForInput(cleanFloat(0.5 * (tr - s))));
      }
      i += 2;
    } else {
      vals.push(formatForInput(cleanFloat(Math.abs(A[i][i]) < 1e-8 ? 0 : A[i][i])));
      i += 1;
    }
  }
  return vals;
}

export function analyzeMatrices(params: {
  size: MatrixSize;
  matrixA: number[][];
  matrixB: number[][];
  binaryOp: MatrixBinaryOp;
}): MatrixAnalysisResult {
  const { size, matrixA, matrixB, binaryOp } = params;
  const A = matrixA.slice(0, size).map((r) => r.slice(0, size));
  const B = matrixB.slice(0, size).map((r) => r.slice(0, size));

  let trace = 0;
  let sqSum = 0;
  for (let i = 0; i < size; i++) {
    trace += A[i][i];
    for (let j = 0; j < size; j++) sqSum += A[i][j] * A[i][j];
  }
  trace = cleanFloat(trace);
  const frobeniusNorm = cleanFloat(Math.sqrt(sqSum));

  const transpose: number[][] = Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => cleanFloat(A[j][i]))
  );

  const { rref, rank, det, pivotSteps } = computeRrefAndDet(A);
  const inverse = det !== 0 ? computeInverse(A) : null;
  const eigenvalues = qrEigenvalues(A);

  let binaryResult: number[][] | null = null;
  if (binaryOp === 'add') {
    binaryResult = A.map((row, i) => row.map((v, j) => cleanFloat(v + B[i][j])));
  } else if (binaryOp === 'sub') {
    binaryResult = A.map((row, i) => row.map((v, j) => cleanFloat(v - B[i][j])));
  } else if (binaryOp === 'mul') {
    binaryResult = Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) => {
        let sum = 0;
        for (let k = 0; k < size; k++) sum += A[i][k] * B[k][j];
        return cleanFloat(sum);
      })
    );
  }

  const steps: AdvancedStep[] = [
    {
      title: `1. Matrix ${size}×${size} invariants`,
      detail: `Trace tr(A) = Σ Aᵢᵢ = ${formatForInput(trace)} · Frobenius ||A|| = ${formatForInput(frobeniusNorm)}`,
      expressionState: `det(A) = ${formatForInput(det)} · rank(A) = ${rank}`,
    },
    ...pivotSteps.slice(0, 6),
    {
      title: det !== 0 ? 'Gauss-Jordan Inverse A⁻¹ computed' : 'Singular matrix (det = 0)',
      detail: det !== 0 ? 'Augmented [A | I] reduced to [I | A⁻¹]' : 'Matrix has linearly dependent rows; A⁻¹ does not exist',
    },
    {
      title: 'Eigenvalue spectrum λ',
      detail: size === 2 ? 'Characteristic polynomial λ² - tr(A)λ + det(A) = 0' : 'Orthogonal QR spectral iteration',
      expressionState: eigenvalues.join(', '),
    },
  ];

  return {
    determinant: det,
    trace,
    frobeniusNorm,
    rank,
    transpose,
    rref,
    inverse,
    eigenvalues,
    binaryResult,
    steps,
  };
}

// ============================================================================
// 4. STATISTICS & LINEAR REGRESSION ANALYZER
// ============================================================================

export interface StatisticsResult {
  count: number;
  sum: number;
  mean: number;
  median: number;
  modes: number[];
  min: number;
  max: number;
  range: number;
  q1: number;
  q3: number;
  iqr: number;
  sampleVariance: number;
  popVariance: number;
  sampleStdDev: number;
  popStdDev: number;
  sem: number;
  skewness: number | null;
  regression: {
    slope: number;
    intercept: number;
    r: number;
    rSquared: number;
    rmse: number;
    equationExpr: string;
  } | null;
  steps: AdvancedStep[];
  error: string | null;
}

function parseNumberList(raw: string): number[] {
  const cleaned = raw.trim();
  if (!cleaned) return [];
  return cleaned
    .split(/[\s,;]+/)
    .filter(Boolean)
    .map((tok) => {
      const n = Number(tok);
      if (!Number.isFinite(n)) throw new Error(`Invalid numeric value "${tok}"`);
      return n;
    });
}

function medianSorted(arr: number[]): number {
  const n = arr.length;
  if (n === 0) return 0;
  const mid = Math.floor(n / 2);
  return n % 2 === 0 ? 0.5 * (arr[mid - 1] + arr[mid]) : arr[mid];
}

export function analyzeStatistics(params: {
  xInput: string;
  yInput: string;
}): StatisticsResult {
  const emptyRes = (error: string): StatisticsResult => ({
    count: 0,
    sum: 0,
    mean: 0,
    median: 0,
    modes: [],
    min: 0,
    max: 0,
    range: 0,
    q1: 0,
    q3: 0,
    iqr: 0,
    sampleVariance: 0,
    popVariance: 0,
    sampleStdDev: 0,
    popStdDev: 0,
    sem: 0,
    skewness: null,
    regression: null,
    steps: [],
    error,
  });

  let xs: number[];
  let ys: number[];
  try {
    xs = parseNumberList(params.xInput);
    ys = parseNumberList(params.yInput);
  } catch (err) {
    return emptyRes(err instanceof Error ? err.message : 'Invalid dataset');
  }

  if (xs.length === 0) return emptyRes('Enter at least one number in dataset X');
  if (ys.length > 0 && ys.length !== xs.length) {
    return emptyRes(`Paired regression requires equal counts (X has ${xs.length}, Y has ${ys.length})`);
  }

  const n = xs.length;
  const sum = cleanFloat(xs.reduce((a, b) => a + b, 0));
  const mean = cleanFloat(sum / n);
  const sorted = [...xs].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[n - 1];
  const range = cleanFloat(max - min);
  const median = cleanFloat(medianSorted(sorted));

  const lowerHalf = sorted.slice(0, Math.floor(n / 2));
  const upperHalf = sorted.slice(Math.ceil(n / 2));
  const q1 = cleanFloat(n === 1 ? sorted[0] : medianSorted(lowerHalf));
  const q3 = cleanFloat(n === 1 ? sorted[0] : medianSorted(upperHalf));
  const iqr = cleanFloat(q3 - q1);

  const freq = new Map<number, number>();
  let maxFreq = 0;
  for (const val of xs) {
    const f = (freq.get(val) ?? 0) + 1;
    freq.set(val, f);
    if (f > maxFreq) maxFreq = f;
  }
  const modes = maxFreq > 1 ? Array.from(freq.entries()).filter(([, c]) => c === maxFreq).map(([v]) => v) : [];

  const sqDiffSum = xs.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const popVariance = cleanFloat(sqDiffSum / n);
  const sampleVariance = n > 1 ? cleanFloat(sqDiffSum / (n - 1)) : 0;
  const popStdDev = cleanFloat(Math.sqrt(popVariance));
  const sampleStdDev = cleanFloat(Math.sqrt(sampleVariance));
  const sem = cleanFloat(sampleStdDev / Math.sqrt(n));

  let skewness: number | null = null;
  if (n >= 3 && popStdDev > 0) {
    const m3 = xs.reduce((acc, v) => acc + ((v - mean) / popStdDev) ** 3, 0) / n;
    skewness = cleanFloat(m3);
  }

  let regression: StatisticsResult['regression'] = null;
  if (ys.length === n && n >= 2) {
    const meanY = ys.reduce((a, b) => a + b, 0) / n;
    let sxx = 0;
    let syy = 0;
    let sxy = 0;
    for (let i = 0; i < n; i++) {
      const dx = xs[i] - mean;
      const dy = ys[i] - meanY;
      sxx += dx * dx;
      syy += dy * dy;
      sxy += dx * dy;
    }
    if (sxx > 0) {
      const slope = cleanFloat(sxy / sxx);
      const intercept = cleanFloat(meanY - slope * mean);
      const r = syy > 0 ? cleanFloat(sxy / Math.sqrt(sxx * syy)) : 1;
      const rSquared = cleanFloat(r * r);
      let sse = 0;
      for (let i = 0; i < n; i++) {
        const pred = slope * xs[i] + intercept;
        sse += (ys[i] - pred) ** 2;
      }
      const rmse = cleanFloat(Math.sqrt(sse / n));
      const absB = formatForInput(Math.abs(intercept));
      const equationExpr =
        Math.abs(intercept) < 1e-12
          ? `${formatForInput(slope)}*x`
          : `${formatForInput(slope)}*x ${intercept >= 0 ? '+' : '-'} ${absB}`;

      regression = { slope, intercept, r, rSquared, rmse, equationExpr };
    }
  }

  const steps: AdvancedStep[] = [
    {
      title: '1. Sort & compute central tendency',
      detail: `n = ${n} · Sum Σx = ${formatForInput(sum)} · Sorted bounds [${formatForInput(min)}, ${formatForInput(max)}]`,
      expressionState: `Mean = ${formatForInput(mean)} · Median = ${formatForInput(median)}`,
    },
    {
      title: '2. Quartiles & Interquartile Spread',
      detail: `Q₁ = ${formatForInput(q1)} · Q₃ = ${formatForInput(q3)}`,
      expressionState: `IQR = ${formatForInput(iqr)} · Range = ${formatForInput(range)}`,
    },
    {
      title: '3. Dispersion & Standard Deviation',
      detail: `Σ(xᵢ - x̄)² = ${formatForInput(cleanFloat(sqDiffSum))}`,
      expressionState: `s = ${formatForInput(sampleStdDev)} (sample) · σ = ${formatForInput(popStdDev)} (pop)`,
    },
  ];

  if (regression) {
    steps.push({
      title: '4. Ordinary Least-Squares Linear Regression',
      detail: `Pearson r = ${formatForInput(regression.r)} · R² = ${formatForInput(regression.rSquared)} · RMSE = ${formatForInput(regression.rmse)}`,
      expressionState: `y = ${regression.equationExpr}`,
    });
  }

  return {
    count: n,
    sum,
    mean,
    median,
    modes,
    min,
    max,
    range,
    q1,
    q3,
    iqr,
    sampleVariance,
    popVariance,
    sampleStdDev,
    popStdDev,
    sem,
    skewness,
    regression,
    steps,
    error: null,
  };
}
