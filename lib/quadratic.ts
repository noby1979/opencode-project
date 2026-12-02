import { cleanFloat, formatForInput } from './math-engine';

export type QuadraticRootNature =
  | 'two-real'
  | 'double-real'
  | 'complex'
  | 'linear'
  | 'degenerate-none'
  | 'degenerate-infinite';

export interface ComplexRoot {
  real: number;
  imag: number;
}

export interface QuadraticSolution {
  a: number;
  b: number;
  c: number;
  nature: QuadraticRootNature;
  natureLabel: string;
  discriminant: number | null;
  realRoots: number[];
  complexRoots: ComplexRoot[];
  vertex: { h: number; k: number; extremum: 'Minimum' | 'Maximum' } | null;
  axisOfSymmetry: number | null;
  yIntercept: number;
  equationDisplay: string;
  rootsSummary: string;
  vertexForm: string | null;
  factoredForm: string | null;
  steps: Array<{ title: string; detail: string }>;
}

function fmtCoeff(val: number): string {
  const c = cleanFloat(val);
  return formatForInput(c);
}

function fmtSignedTerm(val: number, suffix: string, isFirst: boolean): string {
  const c = cleanFloat(val);
  if (c === 0) return '';
  const absVal = Math.abs(c);
  const coeffStr = suffix && absVal === 1 ? '' : fmtCoeff(absVal);
  if (isFirst) {
    return `${c < 0 ? '−' : ''}${coeffStr}${suffix}`;
  }
  return ` ${c < 0 ? '−' : '+'} ${coeffStr}${suffix}`;
}

export function formatQuadraticEquation(a: number, b: number, c: number): string {
  const parts: string[] = [];
  const t1 = fmtSignedTerm(a, 'x²', true);
  if (t1) parts.push(t1);
  const t2 = fmtSignedTerm(b, 'x', parts.length === 0);
  if (t2) parts.push(t2);
  const t3 = fmtSignedTerm(c, '', parts.length === 0);
  if (t3) parts.push(t3);
  if (parts.length === 0) return '0 = 0';
  return `${parts.join('')} = 0`;
}

export function formatComplex(real: number, imag: number): string {
  const r = cleanFloat(real);
  const im = cleanFloat(Math.abs(imag));
  const imStr = im === 1 ? 'i' : `${fmtCoeff(im)}i`;
  if (r === 0) {
    return imag < 0 ? `−${imStr}` : imStr;
  }
  return `${fmtCoeff(r)} ${imag < 0 ? '−' : '+'} ${imStr}`;
}

export function solveQuadratic(aRaw: number, bRaw: number, cRaw: number): QuadraticSolution {
  const a = cleanFloat(aRaw);
  const b = cleanFloat(bRaw);
  const c = cleanFloat(cRaw);
  const equationDisplay = formatQuadraticEquation(a, b, c);

  if (a === 0) {
    if (b === 0) {
      if (c === 0) {
        return {
          a,
          b,
          c,
          nature: 'degenerate-infinite',
          natureLabel: 'Identity (Infinite Solutions)',
          discriminant: null,
          realRoots: [],
          complexRoots: [],
          vertex: null,
          axisOfSymmetry: null,
          yIntercept: c,
          equationDisplay,
          rootsSummary: 'All real numbers (0 = 0)',
          vertexForm: null,
          factoredForm: null,
          steps: [
            {
              title: 'Degenerate Case (a = 0, b = 0, c = 0)',
              detail: 'The equation simplifies to 0 = 0, which holds for every x ∈ ℝ.',
            },
          ],
        };
      }
      return {
        a,
        b,
        c,
        nature: 'degenerate-none',
        natureLabel: 'No Solution (Inconsistent)',
        discriminant: null,
        realRoots: [],
        complexRoots: [],
        vertex: null,
        axisOfSymmetry: null,
        yIntercept: c,
        equationDisplay,
        rootsSummary: 'No solution',
        vertexForm: null,
        factoredForm: null,
        steps: [
          {
            title: 'Degenerate Case (a = 0, b = 0)',
            detail: `The equation reduces to ${fmtCoeff(c)} = 0, which has no solution.`,
          },
        ],
      };
    }

    const root = cleanFloat(-c / b);
    return {
      a,
      b,
      c,
      nature: 'linear',
      natureLabel: 'Linear Equation (a = 0)',
      discriminant: null,
      realRoots: [root],
      complexRoots: [],
      vertex: null,
      axisOfSymmetry: null,
      yIntercept: c,
      equationDisplay,
      rootsSummary: `x = ${fmtCoeff(root)}`,
      vertexForm: null,
      factoredForm: null,
      steps: [
        {
          title: 'Linear Reduction (a = 0)',
          detail: `Since a = 0, solve ${fmtCoeff(b)}x + ${fmtCoeff(c)} = 0 → x = −c / b = ${fmtCoeff(root)}.`,
        },
      ],
    };
  }

  const discriminant = cleanFloat(b * b - 4 * a * c);
  const h = cleanFloat(-b / (2 * a));
  const k = cleanFloat(c - (b * b) / (4 * a));
  const extremum = a > 0 ? 'Minimum' : 'Maximum';

  const hTerm = h === 0 ? 'x' : `(x ${h > 0 ? '−' : '+'} ${fmtCoeff(Math.abs(h))})`;
  const aPrefix = a === 1 ? '' : a === -1 ? '−' : fmtCoeff(a);
  const kSuffix = k === 0 ? '' : ` ${k > 0 ? '+' : '−'} ${fmtCoeff(Math.abs(k))}`;
  const vertexForm = `${aPrefix}${hTerm}²${kSuffix}`;

  const steps: Array<{ title: string; detail: string }> = [
    {
      title: '1. Discriminant (Δ = b² − 4ac)',
      detail: `Δ = (${fmtCoeff(b)})² − 4(${fmtCoeff(a)})(${fmtCoeff(c)}) = ${fmtCoeff(discriminant)}`,
    },
  ];

  if (discriminant > 0) {
    const sqrtD = Math.sqrt(discriminant);
    // Numerically stable quadratic roots
    const q = -0.5 * (b + (b >= 0 ? sqrtD : -sqrtD));
    let r1 = cleanFloat(q !== 0 ? q / a : (-b + sqrtD) / (2 * a));
    let r2 = cleanFloat(q !== 0 ? c / q : (-b - sqrtD) / (2 * a));
    if (r1 < r2) [r1, r2] = [r2, r1];

    const f1 = r1 === 0 ? 'x' : `(x ${r1 > 0 ? '−' : '+'} ${fmtCoeff(Math.abs(r1))})`;
    const f2 = r2 === 0 ? 'x' : `(x ${r2 > 0 ? '−' : '+'} ${fmtCoeff(Math.abs(r2))})`;
    const factoredForm = `${aPrefix}${f1}${f2}`;

    steps.push({
      title: '2. Quadratic Formula (Δ > 0 → 2 Real Roots)',
      detail: `x = (−(${fmtCoeff(b)}) ± √${fmtCoeff(discriminant)}) / (2·${fmtCoeff(a)}) → x₁ = ${fmtCoeff(r1)}, x₂ = ${fmtCoeff(r2)}`,
    });
    steps.push({
      title: '3. Vertex & Axis of Symmetry',
      detail: `h = −b / 2a = ${fmtCoeff(h)}, k = f(h) = ${fmtCoeff(k)} (${extremum} at (${fmtCoeff(h)}, ${fmtCoeff(k)}))`,
    });

    return {
      a,
      b,
      c,
      nature: 'two-real',
      natureLabel: 'Two Distinct Real Roots',
      discriminant,
      realRoots: [r1, r2],
      complexRoots: [],
      vertex: { h, k, extremum },
      axisOfSymmetry: h,
      yIntercept: c,
      equationDisplay,
      rootsSummary: `x₁ = ${fmtCoeff(r1)}, x₂ = ${fmtCoeff(r2)}`,
      vertexForm,
      factoredForm,
      steps,
    };
  }

  if (discriminant === 0) {
    const r = h;
    const f1 = r === 0 ? 'x²' : `(x ${r > 0 ? '−' : '+'} ${fmtCoeff(Math.abs(r))})²`;
    const factoredForm = `${aPrefix}${f1}`;

    steps.push({
      title: '2. Repeated Root (Δ = 0)',
      detail: `x = −b / 2a = −(${fmtCoeff(b)}) / (2·${fmtCoeff(a)}) = ${fmtCoeff(r)}`,
    });
    steps.push({
      title: '3. Vertex Tangent to X-Axis',
      detail: `Vertex sits directly on the x-axis at (${fmtCoeff(h)}, 0) (${extremum}).`,
    });

    return {
      a,
      b,
      c,
      nature: 'double-real',
      natureLabel: 'One Repeated Real Root',
      discriminant: 0,
      realRoots: [r],
      complexRoots: [],
      vertex: { h, k, extremum },
      axisOfSymmetry: h,
      yIntercept: c,
      equationDisplay,
      rootsSummary: `x = ${fmtCoeff(r)} (multiplicity 2)`,
      vertexForm,
      factoredForm,
      steps,
    };
  }

  // Complex conjugate roots (discriminant < 0)
  const realPart = cleanFloat(-b / (2 * a));
  const imagPart = cleanFloat(Math.sqrt(-discriminant) / Math.abs(2 * a));
  const c1 = formatComplex(realPart, imagPart);
  const c2 = formatComplex(realPart, -imagPart);

  steps.push({
    title: '2. Complex Conjugate Roots (Δ < 0)',
    detail: `x = (${fmtCoeff(-b)} ± i√${fmtCoeff(-discriminant)}) / ${fmtCoeff(2 * a)} → x₁ = ${c1}, x₂ = ${c2}`,
  });
  steps.push({
    title: '3. Vertex & Axis of Symmetry',
    detail: `No real x-intercepts. Vertex at (${fmtCoeff(h)}, ${fmtCoeff(k)}) (${extremum}).`,
  });

  return {
    a,
    b,
    c,
    nature: 'complex',
    natureLabel: 'Two Complex Conjugate Roots',
    discriminant,
    realRoots: [],
    complexRoots: [
      { real: realPart, imag: imagPart },
      { real: realPart, imag: -imagPart },
    ],
    vertex: { h, k, extremum },
    axisOfSymmetry: h,
    yIntercept: c,
    equationDisplay,
    rootsSummary: `x₁ = ${c1}, x₂ = ${c2}`,
    vertexForm,
    factoredForm: null,
    steps,
  };
}
