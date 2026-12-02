import { cleanFloat, formatForInput } from './math-engine';

export type GeometryCategory = '2d' | '3d' | 'coordinate';

export type GeometryShapeId =
  | 'right-triangle'
  | 'triangle-sss'
  | 'circle'
  | 'rectangle'
  | 'trapezoid'
  | 'polygon'
  | 'sphere'
  | 'cylinder'
  | 'cone'
  | 'prism'
  | 'coordinate-line';

export interface GeometryMetric {
  label: string;
  value: string;
  numericValue?: number;
  formula?: string;
}

export interface GeometrySolution {
  shapeId: GeometryShapeId;
  shapeLabel: string;
  primaryLabel: string;
  primaryValue: number;
  primaryFormatted: string;
  metrics: GeometryMetric[];
  steps: string[];
  params: Record<string, number>;
}

const deg = (rad: number) => cleanFloat((rad * 180) / Math.PI);
const rad = (d: number) => (d * Math.PI) / 180;

export function solveRightTriangle(
  mode: 'legs' | 'leg-hyp' | 'leg-angle' | 'hyp-angle',
  v1: number,
  v2: number
): GeometrySolution {
  if (!Number.isFinite(v1) || !Number.isFinite(v2) || v1 <= 0 || v2 <= 0) {
    throw new Error('All dimensions must be positive numbers');
  }

  let a = 0;
  let b = 0;
  let c = 0;
  let alpha = 0;
  let beta = 0;
  const steps: string[] = [];

  if (mode === 'legs') {
    a = v1;
    b = v2;
    c = Math.hypot(a, b);
    alpha = deg(Math.atan2(a, b));
    beta = 90 - alpha;
    steps.push(`Pythagorean theorem: c = √(a² + b²) = √(${formatForInput(a)}² + ${formatForInput(b)}²) = ${formatForInput(c)}`);
    steps.push(`Angles: α = arctan(a/b) = ${formatForInput(alpha)}°, β = 90° - α = ${formatForInput(beta)}°`);
  } else if (mode === 'leg-hyp') {
    a = v1;
    c = v2;
    if (c <= a) throw new Error('Hypotenuse c must be strictly greater than leg a');
    b = Math.sqrt(c * c - a * a);
    alpha = deg(Math.asin(a / c));
    beta = 90 - alpha;
    steps.push(`Pythagorean theorem: b = √(c² - a²) = √(${formatForInput(c)}² - ${formatForInput(a)}²) = ${formatForInput(b)}`);
    steps.push(`Angles: α = arcsin(a/c) = ${formatForInput(alpha)}°, β = ${formatForInput(beta)}°`);
  } else if (mode === 'leg-angle') {
    a = v1;
    alpha = v2;
    if (alpha >= 90) throw new Error('Acute angle α must be strictly between 0° and 90°');
    beta = 90 - alpha;
    b = a / Math.tan(rad(alpha));
    c = a / Math.sin(rad(alpha));
    steps.push(`Trigonometry: b = a / tan(${formatForInput(alpha)}°) = ${formatForInput(b)}`);
    steps.push(`Hypotenuse: c = a / sin(${formatForInput(alpha)}°) = ${formatForInput(c)}`);
  } else {
    c = v1;
    alpha = v2;
    if (alpha >= 90) throw new Error('Acute angle α must be strictly between 0° and 90°');
    beta = 90 - alpha;
    a = c * Math.sin(rad(alpha));
    b = c * Math.cos(rad(alpha));
    steps.push(`Sides: a = c·sin(${formatForInput(alpha)}°) = ${formatForInput(a)}, b = c·cos(${formatForInput(alpha)}°) = ${formatForInput(b)}`);
  }

  const area = cleanFloat(0.5 * a * b);
  const perimeter = cleanFloat(a + b + c);
  const altitude = cleanFloat((a * b) / c);
  steps.push(`Area = ½·a·b = ${formatForInput(area)}, Perimeter = a + b + c = ${formatForInput(perimeter)}`);

  return {
    shapeId: 'right-triangle',
    shapeLabel: 'Right Triangle',
    primaryLabel: 'Hypotenuse / Area',
    primaryValue: area,
    primaryFormatted: `Area ${formatForInput(area)} · c = ${formatForInput(c)}`,
    metrics: [
      { label: 'Leg a', value: formatForInput(a), numericValue: a },
      { label: 'Leg b', value: formatForInput(b), numericValue: b },
      { label: 'Hypotenuse c', value: formatForInput(c), numericValue: c, formula: '√(a² + b²)' },
      { label: 'Area', value: formatForInput(area), numericValue: area, formula: '½·a·b' },
      { label: 'Perimeter', value: formatForInput(perimeter), numericValue: perimeter, formula: 'a + b + c' },
      { label: 'Angle α / β', value: `${formatForInput(alpha)}° / ${formatForInput(beta)}°` },
      { label: 'Altitude h_c', value: formatForInput(altitude), numericValue: altitude, formula: '(a·b)/c' },
    ],
    steps,
    params: { a: cleanFloat(a), b: cleanFloat(b), c: cleanFloat(c), alpha: cleanFloat(alpha), beta: cleanFloat(beta) },
  };
}

export function solveTriangleSSS(a: number, b: number, c: number): GeometrySolution {
  if (![a, b, c].every((v) => Number.isFinite(v) && v > 0)) {
    throw new Error('All three side lengths must be positive');
  }
  if (a + b <= c || a + c <= b || b + c <= a) {
    throw new Error('Triangle inequality violated: sum of any two sides must exceed the third');
  }
  const s = (a + b + c) / 2;
  const area = cleanFloat(Math.sqrt(s * (s - a) * (s - b) * (s - c)));
  const perimeter = cleanFloat(a + b + c);

  const cosA = Math.max(-1, Math.min(1, (b * b + c * c - a * a) / (2 * b * c)));
  const cosB = Math.max(-1, Math.min(1, (a * a + c * c - b * b) / (2 * a * c)));
  const A = deg(Math.acos(cosA));
  const B = deg(Math.acos(cosB));
  const C = cleanFloat(180 - A - B);

  const inradius = cleanFloat(area / s);
  const circumradius = cleanFloat((a * b * c) / (4 * area));

  return {
    shapeId: 'triangle-sss',
    shapeLabel: 'General Triangle (SSS)',
    primaryLabel: 'Area',
    primaryValue: area,
    primaryFormatted: formatForInput(area),
    metrics: [
      { label: 'Area (Heron)', value: formatForInput(area), numericValue: area, formula: '√(s(s-a)(s-b)(s-c))' },
      { label: 'Perimeter', value: formatForInput(perimeter), numericValue: perimeter, formula: 'a + b + c' },
      { label: 'Semiperimeter s', value: formatForInput(s), numericValue: s },
      { label: 'Angle A (opp. a)', value: `${formatForInput(A)}°`, numericValue: A },
      { label: 'Angle B (opp. b)', value: `${formatForInput(B)}°`, numericValue: B },
      { label: 'Angle C (opp. c)', value: `${formatForInput(C)}°`, numericValue: C },
      { label: 'Inradius / Circumradius', value: `${formatForInput(inradius)} / ${formatForInput(circumradius)}` },
    ],
    steps: [
      `Semiperimeter: s = (${formatForInput(a)} + ${formatForInput(b)} + ${formatForInput(c)}) / 2 = ${formatForInput(s)}`,
      `Heron's formula: Area = √(${formatForInput(s)}·(${formatForInput(s - a)})·(${formatForInput(s - b)})·(${formatForInput(s - c)})) = ${formatForInput(area)}`,
      `Law of Cosines: A = ${formatForInput(A)}°, B = ${formatForInput(B)}°, C = ${formatForInput(C)}°`,
    ],
    params: { a, b, c, A, B, C },
  };
}

export function solveCircle(
  knownBy: 'radius' | 'diameter' | 'circumference' | 'area',
  val: number,
  sectorDeg = 360
): GeometrySolution {
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error('Value must be positive');
  }
  if (!Number.isFinite(sectorDeg) || sectorDeg <= 0 || sectorDeg > 360) {
    throw new Error('Sector angle must be between 0° and 360°');
  }

  let r = val;
  const steps: string[] = [];
  if (knownBy === 'diameter') {
    r = val / 2;
    steps.push(`Radius: r = d / 2 = ${formatForInput(r)}`);
  } else if (knownBy === 'circumference') {
    r = val / (2 * Math.PI);
    steps.push(`Radius: r = C / (2π) = ${formatForInput(r)}`);
  } else if (knownBy === 'area') {
    r = Math.sqrt(val / Math.PI);
    steps.push(`Radius: r = √(A / π) = ${formatForInput(r)}`);
  } else {
    steps.push(`Given radius: r = ${formatForInput(r)}`);
  }

  const d = cleanFloat(2 * r);
  const c = cleanFloat(2 * Math.PI * r);
  const area = cleanFloat(Math.PI * r * r);
  const arcLen = cleanFloat(c * (sectorDeg / 360));
  const sectorArea = cleanFloat(area * (sectorDeg / 360));

  steps.push(`Circumference: C = 2πr = ${formatForInput(c)}`);
  steps.push(`Area: A = πr² = ${formatForInput(area)}`);

  return {
    shapeId: 'circle',
    shapeLabel: 'Circle & Sector',
    primaryLabel: 'Area',
    primaryValue: area,
    primaryFormatted: formatForInput(area),
    metrics: [
      { label: 'Radius r', value: formatForInput(r), numericValue: r },
      { label: 'Diameter d', value: formatForInput(d), numericValue: d, formula: '2r' },
      { label: 'Circumference C', value: formatForInput(c), numericValue: c, formula: '2πr' },
      { label: 'Area A', value: formatForInput(area), numericValue: area, formula: 'πr²' },
      { label: `Arc Length (${formatForInput(sectorDeg)}°)`, value: formatForInput(arcLen), numericValue: arcLen },
      { label: `Sector Area (${formatForInput(sectorDeg)}°)`, value: formatForInput(sectorArea), numericValue: sectorArea },
    ],
    steps,
    params: { r: cleanFloat(r), sectorDeg },
  };
}

export function solveRectangle(w: number, h: number): GeometrySolution {
  if (!Number.isFinite(w) || !Number.isFinite(h) || w <= 0 || h <= 0) {
    throw new Error('Width and height must be positive');
  }
  const area = cleanFloat(w * h);
  const perimeter = cleanFloat(2 * (w + h));
  const diagonal = cleanFloat(Math.hypot(w, h));
  return {
    shapeId: 'rectangle',
    shapeLabel: Math.abs(w - h) < 1e-12 ? 'Square' : 'Rectangle',
    primaryLabel: 'Area',
    primaryValue: area,
    primaryFormatted: formatForInput(area),
    metrics: [
      { label: 'Area', value: formatForInput(area), numericValue: area, formula: 'w × h' },
      { label: 'Perimeter', value: formatForInput(perimeter), numericValue: perimeter, formula: '2(w + h)' },
      { label: 'Diagonal d', value: formatForInput(diagonal), numericValue: diagonal, formula: '√(w² + h²)' },
    ],
    steps: [
      `Area: A = ${formatForInput(w)} × ${formatForInput(h)} = ${formatForInput(area)}`,
      `Perimeter: P = 2(${formatForInput(w)} + ${formatForInput(h)}) = ${formatForInput(perimeter)}`,
      `Diagonal: d = √(${formatForInput(w)}² + ${formatForInput(h)}²) = ${formatForInput(diagonal)}`,
    ],
    params: { w, h },
  };
}

export function solveTrapezoid(a: number, b: number, h: number): GeometrySolution {
  if (![a, b, h].every((v) => Number.isFinite(v) && v > 0)) {
    throw new Error('Top base a, bottom base b, and height h must be positive');
  }
  const area = cleanFloat(0.5 * (a + b) * h);
  const median = cleanFloat(0.5 * (a + b));
  const isoLeg = cleanFloat(Math.hypot((b - a) / 2, h));
  const isoPerimeter = cleanFloat(a + b + 2 * isoLeg);

  return {
    shapeId: 'trapezoid',
    shapeLabel: 'Trapezoid',
    primaryLabel: 'Area',
    primaryValue: area,
    primaryFormatted: formatForInput(area),
    metrics: [
      { label: 'Area', value: formatForInput(area), numericValue: area, formula: '½(a + b)h' },
      { label: 'Midsegment (Median)', value: formatForInput(median), numericValue: median, formula: '(a + b)/2' },
      { label: 'Isosceles Leg', value: formatForInput(isoLeg), numericValue: isoLeg },
      { label: 'Isosceles Perimeter', value: formatForInput(isoPerimeter), numericValue: isoPerimeter },
    ],
    steps: [
      `Area = ½(${formatForInput(a)} + ${formatForInput(b)}) × ${formatForInput(h)} = ${formatForInput(area)}`,
      `Midsegment = (${formatForInput(a)} + ${formatForInput(b)}) / 2 = ${formatForInput(median)}`,
    ],
    params: { a, b, h },
  };
}

export function solveRegularPolygon(n: number, s: number): GeometrySolution {
  if (!Number.isInteger(n) || n < 3 || n > 100) {
    throw new Error('Number of sides n must be an integer between 3 and 100');
  }
  if (!Number.isFinite(s) || s <= 0) {
    throw new Error('Side length s must be positive');
  }
  const perimeter = cleanFloat(n * s);
  const apothem = cleanFloat(s / (2 * Math.tan(Math.PI / n)));
  const circumradius = cleanFloat(s / (2 * Math.sin(Math.PI / n)));
  const area = cleanFloat(0.5 * perimeter * apothem);
  const interior = cleanFloat(((n - 2) * 180) / n);
  const exterior = cleanFloat(360 / n);

  return {
    shapeId: 'polygon',
    shapeLabel: `Regular ${n}-gon`,
    primaryLabel: 'Area',
    primaryValue: area,
    primaryFormatted: formatForInput(area),
    metrics: [
      { label: 'Area', value: formatForInput(area), numericValue: area, formula: '(n·s²)/(4·tan(π/n))' },
      { label: 'Perimeter', value: formatForInput(perimeter), numericValue: perimeter, formula: 'n·s' },
      { label: 'Interior Angle', value: `${formatForInput(interior)}°`, numericValue: interior },
      { label: 'Exterior Angle', value: `${formatForInput(exterior)}°`, numericValue: exterior },
      { label: 'Apothem r_in', value: formatForInput(apothem), numericValue: apothem },
      { label: 'Circumradius R', value: formatForInput(circumradius), numericValue: circumradius },
    ],
    steps: [
      `Perimeter: P = ${n} × ${formatForInput(s)} = ${formatForInput(perimeter)}`,
      `Apothem: a = s / (2·tan(π/${n})) = ${formatForInput(apothem)}`,
      `Area: A = ½·P·a = ${formatForInput(area)}`,
    ],
    params: { n, s },
  };
}

export function solveSphere(
  knownBy: 'radius' | 'surface' | 'volume',
  val: number
): GeometrySolution {
  if (!Number.isFinite(val) || val <= 0) {
    throw new Error('Value must be positive');
  }
  let r = val;
  if (knownBy === 'surface') r = Math.sqrt(val / (4 * Math.PI));
  if (knownBy === 'volume') r = Math.cbrt((3 * val) / (4 * Math.PI));

  const d = cleanFloat(2 * r);
  const surface = cleanFloat(4 * Math.PI * r * r);
  const volume = cleanFloat((4 / 3) * Math.PI * r * r * r);
  const circumference = cleanFloat(2 * Math.PI * r);

  return {
    shapeId: 'sphere',
    shapeLabel: 'Sphere (3D)',
    primaryLabel: 'Volume',
    primaryValue: volume,
    primaryFormatted: formatForInput(volume),
    metrics: [
      { label: 'Radius r', value: formatForInput(r), numericValue: r },
      { label: 'Diameter d', value: formatForInput(d), numericValue: d },
      { label: 'Volume V', value: formatForInput(volume), numericValue: volume, formula: '(4/3)πr³' },
      { label: 'Surface Area S', value: formatForInput(surface), numericValue: surface, formula: '4πr²' },
      { label: 'Great Circle C', value: formatForInput(circumference), numericValue: circumference },
    ],
    steps: [
      `Radius: r = ${formatForInput(r)}`,
      `Volume: V = (4/3)πr³ = ${formatForInput(volume)}`,
      `Surface Area: S = 4πr² = ${formatForInput(surface)}`,
    ],
    params: { r: cleanFloat(r) },
  };
}

export function solveCylinder(r: number, h: number): GeometrySolution {
  if (!Number.isFinite(r) || !Number.isFinite(h) || r <= 0 || h <= 0) {
    throw new Error('Radius and height must be positive');
  }
  const volume = cleanFloat(Math.PI * r * r * h);
  const lateral = cleanFloat(2 * Math.PI * r * h);
  const baseArea = cleanFloat(Math.PI * r * r);
  const totalSurface = cleanFloat(lateral + 2 * baseArea);

  return {
    shapeId: 'cylinder',
    shapeLabel: 'Right Circular Cylinder',
    primaryLabel: 'Volume',
    primaryValue: volume,
    primaryFormatted: formatForInput(volume),
    metrics: [
      { label: 'Volume V', value: formatForInput(volume), numericValue: volume, formula: 'πr²h' },
      { label: 'Total Surface Area', value: formatForInput(totalSurface), numericValue: totalSurface, formula: '2πr(r + h)' },
      { label: 'Lateral Area', value: formatForInput(lateral), numericValue: lateral, formula: '2πrh' },
      { label: 'Base Area', value: formatForInput(baseArea), numericValue: baseArea, formula: 'πr²' },
    ],
    steps: [
      `Base Area = π(${formatForInput(r)})² = ${formatForInput(baseArea)}`,
      `Volume = πr²h = ${formatForInput(volume)}`,
      `Total Surface Area = 2πrh + 2πr² = ${formatForInput(totalSurface)}`,
    ],
    params: { r, h },
  };
}

export function solveCone(r: number, h: number): GeometrySolution {
  if (!Number.isFinite(r) || !Number.isFinite(h) || r <= 0 || h <= 0) {
    throw new Error('Radius and height must be positive');
  }
  const slant = cleanFloat(Math.hypot(r, h));
  const volume = cleanFloat((1 / 3) * Math.PI * r * r * h);
  const lateral = cleanFloat(Math.PI * r * slant);
  const baseArea = cleanFloat(Math.PI * r * r);
  const totalSurface = cleanFloat(lateral + baseArea);

  return {
    shapeId: 'cone',
    shapeLabel: 'Right Circular Cone',
    primaryLabel: 'Volume',
    primaryValue: volume,
    primaryFormatted: formatForInput(volume),
    metrics: [
      { label: 'Volume V', value: formatForInput(volume), numericValue: volume, formula: '⅓πr²h' },
      { label: 'Slant Height l', value: formatForInput(slant), numericValue: slant, formula: '√(r² + h²)' },
      { label: 'Lateral Surface', value: formatForInput(lateral), numericValue: lateral, formula: 'πrl' },
      { label: 'Total Surface Area', value: formatForInput(totalSurface), numericValue: totalSurface, formula: 'πr(r + l)' },
    ],
    steps: [
      `Slant Height: l = √(${formatForInput(r)}² + ${formatForInput(h)}²) = ${formatForInput(slant)}`,
      `Volume: V = ⅓πr²h = ${formatForInput(volume)}`,
      `Total Surface Area: S = πr(r + l) = ${formatForInput(totalSurface)}`,
    ],
    params: { r, h, slant },
  };
}

export function solvePrism(l: number, w: number, h: number): GeometrySolution {
  if (![l, w, h].every((v) => Number.isFinite(v) && v > 0)) {
    throw new Error('Length, width, and height must be positive');
  }
  const volume = cleanFloat(l * w * h);
  const surface = cleanFloat(2 * (l * w + l * h + w * h));
  const diagonal = cleanFloat(Math.sqrt(l * l + w * w + h * h));

  return {
    shapeId: 'prism',
    shapeLabel: 'Rectangular Prism',
    primaryLabel: 'Volume',
    primaryValue: volume,
    primaryFormatted: formatForInput(volume),
    metrics: [
      { label: 'Volume V', value: formatForInput(volume), numericValue: volume, formula: 'l·w·h' },
      { label: 'Surface Area S', value: formatForInput(surface), numericValue: surface, formula: '2(lw + lh + wh)' },
      { label: 'Space Diagonal', value: formatForInput(diagonal), numericValue: diagonal, formula: '√(l² + w² + h²)' },
    ],
    steps: [
      `Volume = ${formatForInput(l)} × ${formatForInput(w)} × ${formatForInput(h)} = ${formatForInput(volume)}`,
      `Surface Area = 2(${formatForInput(l * w)} + ${formatForInput(l * h)} + ${formatForInput(w * h)}) = ${formatForInput(surface)}`,
      `Space Diagonal = √(${formatForInput(l)}² + ${formatForInput(w)}² + ${formatForInput(h)}²) = ${formatForInput(diagonal)}`,
    ],
    params: { l, w, h },
  };
}

export function solveCoordinateLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number
): GeometrySolution {
  if (![x1, y1, x2, y2].every(Number.isFinite)) {
    throw new Error('All coordinates must be valid finite numbers');
  }
  const dx = cleanFloat(x2 - x1);
  const dy = cleanFloat(y2 - y1);
  const distance = cleanFloat(Math.hypot(dx, dy));
  const mx = cleanFloat((x1 + x2) / 2);
  const my = cleanFloat((y1 + y2) / 2);
  const isVertical = Math.abs(dx) < 1e-12;
  const slope = isVertical ? null : cleanFloat(dy / dx);
  const yIntercept = slope === null ? null : cleanFloat(y1 - slope * x1);
  const lineEq =
    slope === null || yIntercept === null
      ? `x = ${formatForInput(x1)}`
      : slope === 0
      ? `y = ${formatForInput(y1)}`
      : `y = ${formatForInput(slope)}x ${yIntercept >= 0 ? '+' : '-'} ${formatForInput(Math.abs(yIntercept))}`;

  return {
    shapeId: 'coordinate-line',
    shapeLabel: '2-Point Coordinate Line',
    primaryLabel: 'Distance',
    primaryValue: distance,
    primaryFormatted: formatForInput(distance),
    metrics: [
      { label: 'Distance d', value: formatForInput(distance), numericValue: distance, formula: '√((Δx)² + (Δy)²)' },
      { label: 'Midpoint M', value: `(${formatForInput(mx)}, ${formatForInput(my)})` },
      { label: 'Slope m', value: slope === null ? 'Undefined (vertical)' : formatForInput(slope), numericValue: slope ?? undefined },
      { label: 'Line Equation', value: lineEq },
      { label: 'Δx / Δy', value: `${formatForInput(dx)} / ${formatForInput(dy)}` },
    ],
    steps: [
      `Δx = ${formatForInput(x2)} - ${formatForInput(x1)} = ${formatForInput(dx)}, Δy = ${formatForInput(y2)} - ${formatForInput(y1)} = ${formatForInput(dy)}`,
      `Distance = √((${formatForInput(dx)})² + (${formatForInput(dy)})²) = ${formatForInput(distance)}`,
      `Midpoint = ((${formatForInput(x1)}+${formatForInput(x2)})/2, (${formatForInput(y1)}+${formatForInput(y2)})/2) = (${formatForInput(mx)}, ${formatForInput(my)})`,
      `Equation: ${lineEq}`,
    ],
    params: { x1, y1, x2, y2, mx, my },
  };
}
