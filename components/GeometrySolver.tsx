'use client';

import React, { useMemo, useState } from 'react';
import { BookmarkPlus, Calculator, Check, Copy } from 'lucide-react';
import {
  solveCircle,
  solveCone,
  solveCoordinateLine,
  solveCylinder,
  solvePrism,
  solveRectangle,
  solveRegularPolygon,
  solveRightTriangle,
  solveSphere,
  solveTrapezoid,
  solveTriangleSSS,
  type GeometryCategory,
  type GeometryShapeId,
  type GeometrySolution,
} from '@/lib/geometry';
import { formatForInput } from '@/lib/math-engine';
import StepByStepPanel from './StepByStepPanel';

interface GeometrySolverProps {
  onLogGeometry: (payload: {
    shapeId: string;
    shapeLabel: string;
    inputsSummary: string;
    primaryResult: string;
    primaryValue: number;
  }) => void;
  onSendToCalculator: (value: number) => void;
}

const SHAPES: Array<{
  id: GeometryShapeId;
  label: string;
  category: GeometryCategory;
}> = [
  { id: 'right-triangle', label: 'Right Triangle', category: '2d' },
  { id: 'triangle-sss', label: 'Triangle (SSS)', category: '2d' },
  { id: 'circle', label: 'Circle & Sector', category: '2d' },
  { id: 'rectangle', label: 'Rectangle', category: '2d' },
  { id: 'trapezoid', label: 'Trapezoid', category: '2d' },
  { id: 'polygon', label: 'Regular Polygon', category: '2d' },
  { id: 'sphere', label: 'Sphere', category: '3d' },
  { id: 'cylinder', label: 'Cylinder', category: '3d' },
  { id: 'cone', label: 'Cone', category: '3d' },
  { id: 'prism', label: 'Prism (Box)', category: '3d' },
  { id: 'coordinate-line', label: '2-Point Line', category: 'coordinate' },
];

function ShapeBlueprint({ solution }: { solution: GeometrySolution | null }) {
  if (!solution) return null;
  const W = 360;
  const H = 220;

  return (
    <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-[#FAFBFD] dark:bg-[#090C12] overflow-hidden flex flex-col">
      <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono text-slate-500 dark:text-slate-400">
        <span>Blueprint Schematic</span>
        <span>{solution.shapeLabel}</span>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto max-h-[220px] block"
        role="img"
        aria-label={`${solution.shapeLabel} geometric diagram`}
      >
        {solution.shapeId === 'right-triangle' && (
          <g>
            <polygon
              points="75,175 75,45 275,175"
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2.2"
            />
            <polyline
              points="75,159 91,159 91,175"
              fill="none"
              stroke="#64748B"
              strokeWidth="1.5"
            />
            <text x="58" y="114" fontSize="12" fill="#D97706" className="font-mono">
              a={formatForInput(solution.params.a)}
            </text>
            <text x="165" y="196" fontSize="12" fill="#D97706" className="font-mono">
              b={formatForInput(solution.params.b)}
            </text>
            <text x="180" y="100" fontSize="12" fill="#2563EB" className="font-mono">
              c={formatForInput(solution.params.c)}
            </text>
          </g>
        )}

        {solution.shapeId === 'triangle-sss' && (
          <g>
            <polygon
              points="65,175 295,175 160,45"
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2.2"
            />
            <text x="95" y="102" fontSize="12" fill="#D97706" className="font-mono">
              b={formatForInput(solution.params.b)}
            </text>
            <text x="232" y="102" fontSize="12" fill="#D97706" className="font-mono">
              a={formatForInput(solution.params.a)}
            </text>
            <text x="165" y="195" fontSize="12" fill="#D97706" className="font-mono">
              c={formatForInput(solution.params.c)}
            </text>
          </g>
        )}

        {solution.shapeId === 'circle' && (
          <g>
            <circle
              cx={180}
              cy={110}
              r={72}
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2.2"
            />
            <line
              x1={180}
              y1={110}
              x2={252}
              y2={110}
              stroke="#2563EB"
              strokeWidth="2"
            />
            <circle cx={180} cy={110} r={3} fill="#2563EB" />
            <text x="198" y="102" fontSize="12" fill="#2563EB" className="font-mono">
              r={formatForInput(solution.params.r)}
            </text>
          </g>
        )}

        {solution.shapeId === 'rectangle' && (
          <g>
            <rect
              x={80}
              y={50}
              width={200}
              height={115}
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2.2"
            />
            <line
              x1={80}
              y1={165}
              x2={280}
              y2={50}
              stroke="#2563EB"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text x="165" y="186" fontSize="12" fill="#D97706" className="font-mono">
              w={formatForInput(solution.params.w)}
            </text>
            <text x="288" y="112" fontSize="12" fill="#D97706" className="font-mono">
              h={formatForInput(solution.params.h)}
            </text>
          </g>
        )}

        {solution.shapeId === 'trapezoid' && (
          <g>
            <polygon
              points="115,55 245,55 290,165 70,165"
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2.2"
            />
            <line
              x1={115}
              y1={55}
              x2={115}
              y2={165}
              stroke="#2563EB"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text x="165" y="45" fontSize="12" fill="#D97706" className="font-mono">
              a={formatForInput(solution.params.a)}
            </text>
            <text x="165" y="185" fontSize="12" fill="#D97706" className="font-mono">
              b={formatForInput(solution.params.b)}
            </text>
            <text x="122" y="118" fontSize="12" fill="#2563EB" className="font-mono">
              h={formatForInput(solution.params.h)}
            </text>
          </g>
        )}

        {solution.shapeId === 'polygon' && (() => {
          const n = Math.min(20, Math.max(3, Math.round(solution.params.n)));
          const pts = Array.from({ length: n }, (_, i) => {
            const ang = (2 * Math.PI * i) / n - Math.PI / 2;
            return `${(180 + 72 * Math.cos(ang)).toFixed(1)},${(110 + 72 * Math.sin(ang)).toFixed(1)}`;
          }).join(' ');
          return (
            <g>
              <polygon
                points={pts}
                fill="rgba(217,119,6,0.08)"
                stroke="#D97706"
                strokeWidth="2.2"
              />
              <text x="155" y="114" fontSize="12" fill="#2563EB" className="font-mono">
                n={n}, s={formatForInput(solution.params.s)}
              </text>
            </g>
          );
        })()}

        {solution.shapeId === 'sphere' && (
          <g>
            <circle
              cx={180}
              cy={110}
              r={72}
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2.2"
            />
            <ellipse
              cx={180}
              cy={110}
              rx={72}
              ry={22}
              fill="none"
              stroke="#D97706"
              strokeWidth="1.4"
              strokeDasharray="4 4"
            />
            <line x1={180} y1={110} x2={252} y2={110} stroke="#2563EB" strokeWidth="2" />
            <text x="200" y="100" fontSize="12" fill="#2563EB" className="font-mono">
              r={formatForInput(solution.params.r)}
            </text>
          </g>
        )}

        {solution.shapeId === 'cylinder' && (
          <g>
            <ellipse
              cx={180}
              cy={52}
              rx={68}
              ry={18}
              fill="rgba(217,119,6,0.1)"
              stroke="#D97706"
              strokeWidth="2"
            />
            <line x1={112} y1={52} x2={112} y2={165} stroke="#D97706" strokeWidth="2" />
            <line x1={248} y1={52} x2={248} y2={165} stroke="#D97706" strokeWidth="2" />
            <ellipse
              cx={180}
              cy={165}
              rx={68}
              ry={18}
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2"
            />
            <line x1={180} y1={52} x2={248} y2={52} stroke="#2563EB" strokeWidth="1.8" />
            <text x="205" y="46" fontSize="11" fill="#2563EB" className="font-mono">
              r={formatForInput(solution.params.r)}
            </text>
            <text x="256" y="114" fontSize="11" fill="#D97706" className="font-mono">
              h={formatForInput(solution.params.h)}
            </text>
          </g>
        )}

        {solution.shapeId === 'cone' && (
          <g>
            <ellipse
              cx={180}
              cy={168}
              rx={70}
              ry={18}
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2"
            />
            <line x1={110} y1={168} x2={180} y2={38} stroke="#D97706" strokeWidth="2.2" />
            <line x1={250} y1={168} x2={180} y2={38} stroke="#D97706" strokeWidth="2.2" />
            <line
              x1={180}
              y1={38}
              x2={180}
              y2={168}
              stroke="#2563EB"
              strokeWidth="1.6"
              strokeDasharray="4 4"
            />
            <line x1={180} y1={168} x2={250} y2={168} stroke="#2563EB" strokeWidth="1.8" />
            <text x="186" y="110" fontSize="11" fill="#2563EB" className="font-mono">
              h={formatForInput(solution.params.h)}
            </text>
            <text x="205" y="162" fontSize="11" fill="#2563EB" className="font-mono">
              r={formatForInput(solution.params.r)}
            </text>
          </g>
        )}

        {solution.shapeId === 'prism' && (
          <g>
            <rect
              x={100}
              y={74}
              width={130}
              height={95}
              fill="rgba(217,119,6,0.08)"
              stroke="#D97706"
              strokeWidth="2"
            />
            <polygon
              points="100,74 145,42 275,42 230,74"
              fill="rgba(217,119,6,0.12)"
              stroke="#D97706"
              strokeWidth="2"
            />
            <polygon
              points="230,74 275,42 275,137 230,169"
              fill="rgba(217,119,6,0.05)"
              stroke="#D97706"
              strokeWidth="2"
            />
            <text x="150" y="186" fontSize="11" fill="#D97706" className="font-mono">
              l={formatForInput(solution.params.l)}
            </text>
            <text x="256" y="160" fontSize="11" fill="#2563EB" className="font-mono">
              w={formatForInput(solution.params.w)}
            </text>
            <text x="282" y="94" fontSize="11" fill="#D97706" className="font-mono">
              h={formatForInput(solution.params.h)}
            </text>
          </g>
        )}

        {solution.shapeId === 'coordinate-line' && (() => {
          const { x1, y1, x2, y2, mx, my } = solution.params;
          const minX = Math.min(x1, x2, 0) - 1;
          const maxX = Math.max(x1, x2, 0) + 1;
          const minY = Math.min(y1, y2, 0) - 1;
          const maxY = Math.max(y1, y2, 0) + 1;
          const sx = (x: number) => 24 + ((x - minX) / (maxX - minX)) * (W - 48);
          const sy = (y: number) => H - 24 - ((y - minY) / (maxY - minY)) * (H - 48);
          return (
            <g>
              <line x1={20} y1={sy(0)} x2={W - 20} y2={sy(0)} stroke="#94A3B8" strokeWidth="1" />
              <line x1={sx(0)} y1={16} x2={sx(0)} y2={H - 16} stroke="#94A3B8" strokeWidth="1" />
              <line
                x1={sx(x1)}
                y1={sy(y1)}
                x2={sx(x2)}
                y2={sy(y1)}
                stroke="#2563EB"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <line
                x1={sx(x2)}
                y1={sy(y1)}
                x2={sx(x2)}
                y2={sy(y2)}
                stroke="#2563EB"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <line x1={sx(x1)} y1={sy(y1)} x2={sx(x2)} y2={sy(y2)} stroke="#D97706" strokeWidth="2.4" />
              <circle cx={sx(x1)} cy={sy(y1)} r={4.5} fill="#D97706" />
              <circle cx={sx(x2)} cy={sy(y2)} r={4.5} fill="#D97706" />
              <circle cx={sx(mx)} cy={sy(my)} r={4} fill="#2563EB" stroke="#FFFFFF" strokeWidth="1.2" />
            </g>
          );
        })()}
      </svg>
    </div>
  );
}

export default function GeometrySolver({
  onLogGeometry,
  onSendToCalculator,
}: GeometrySolverProps) {
  const [category, setCategory] = useState<GeometryCategory>('2d');
  const [shapeId, setShapeId] = useState<GeometryShapeId>('right-triangle');

  // Right triangle
  const [rtMode, setRtMode] = useState<'legs' | 'leg-hyp' | 'leg-angle' | 'hyp-angle'>('legs');
  const [rtV1, setRtV1] = useState('3');
  const [rtV2, setRtV2] = useState('4');

  // SSS Triangle
  const [sssA, setSssA] = useState('5');
  const [sssB, setSssB] = useState('6');
  const [sssC, setSssC] = useState('7');

  // Circle
  const [circleBy, setCircleBy] = useState<'radius' | 'diameter' | 'circumference' | 'area'>('radius');
  const [circleVal, setCircleVal] = useState('5');
  const [circleDeg, setCircleDeg] = useState('90');

  // Rectangle
  const [rectW, setRectW] = useState('12');
  const [rectH, setRectH] = useState('5');

  // Trapezoid
  const [trapA, setTrapA] = useState('6');
  const [trapB, setTrapB] = useState('10');
  const [trapH, setTrapH] = useState('4');

  // Regular Polygon
  const [polyN, setPolyN] = useState('6');
  const [polyS, setPolyS] = useState('4');

  // Sphere
  const [sphereBy, setSphereBy] = useState<'radius' | 'surface' | 'volume'>('radius');
  const [sphereVal, setSphereVal] = useState('4');

  // Cylinder & Cone
  const [cylR, setCylR] = useState('3');
  const [cylH, setCylH] = useState('10');

  // Prism
  const [prismL, setPrismL] = useState('4');
  const [prismW, setPrismW] = useState('5');
  const [prismH, setPrismH] = useState('6');

  // Coordinate
  const [cx1, setCx1] = useState('1');
  const [cy1, setCy1] = useState('2');
  const [cx2, setCx2] = useState('7');
  const [cy2, setCy2] = useState('10');

  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [logged, setLogged] = useState(false);

  const visibleShapes = useMemo(
    () => SHAPES.filter((s) => s.category === category),
    [category]
  );

  const handleCategoryChange = (nextCat: GeometryCategory) => {
    setCategory(nextCat);
    const first = SHAPES.find((s) => s.category === nextCat);
    if (first) setShapeId(first.id);
  };

  const outcome = useMemo(() => {
    try {
      let sol: GeometrySolution;
      switch (shapeId) {
        case 'right-triangle':
          sol = solveRightTriangle(rtMode, Number(rtV1), Number(rtV2));
          break;
        case 'triangle-sss':
          sol = solveTriangleSSS(Number(sssA), Number(sssB), Number(sssC));
          break;
        case 'circle':
          sol = solveCircle(circleBy, Number(circleVal), Number(circleDeg || '360'));
          break;
        case 'rectangle':
          sol = solveRectangle(Number(rectW), Number(rectH));
          break;
        case 'trapezoid':
          sol = solveTrapezoid(Number(trapA), Number(trapB), Number(trapH));
          break;
        case 'polygon':
          sol = solveRegularPolygon(Number(polyN), Number(polyS));
          break;
        case 'sphere':
          sol = solveSphere(sphereBy, Number(sphereVal));
          break;
        case 'cylinder':
          sol = solveCylinder(Number(cylR), Number(cylH));
          break;
        case 'cone':
          sol = solveCone(Number(cylR), Number(cylH));
          break;
        case 'prism':
          sol = solvePrism(Number(prismL), Number(prismW), Number(prismH));
          break;
        case 'coordinate-line':
          sol = solveCoordinateLine(Number(cx1), Number(cy1), Number(cx2), Number(cy2));
          break;
      }
      return { solution: sol, error: null as string | null };
    } catch (err) {
      return {
        solution: null,
        error: err instanceof Error ? err.message : 'Invalid geometric inputs',
      };
    }
  }, [
    shapeId,
    rtMode,
    rtV1,
    rtV2,
    sssA,
    sssB,
    sssC,
    circleBy,
    circleVal,
    circleDeg,
    rectW,
    rectH,
    trapA,
    trapB,
    trapH,
    polyN,
    polyS,
    sphereBy,
    sphereVal,
    cylR,
    cylH,
    prismL,
    prismW,
    prismH,
    cx1,
    cy1,
    cx2,
    cy2,
  ]);

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1500);
    } catch {
      // ignore
    }
  };

  const handleLog = () => {
    const sol = outcome.solution;
    if (!sol) return;
    const summary = Object.entries(sol.params)
      .slice(0, 4)
      .map(([k, v]) => `${k}=${formatForInput(v)}`)
      .join(', ');
    onLogGeometry({
      shapeId: sol.shapeId,
      shapeLabel: sol.shapeLabel,
      inputsSummary: summary,
      primaryResult: `${sol.primaryLabel}: ${sol.primaryFormatted}`,
      primaryValue: sol.primaryValue,
    });
    setLogged(true);
    setTimeout(() => setLogged(false), 1500);
  };

  const renderNumberField = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void
  ) => (
    <div
      key={id}
      className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800 focus-within:border-amber-500"
    >
      <label
        htmlFor={id}
        className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
      >
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-full bg-transparent font-mono tabular-nums text-lg font-semibold text-slate-900 dark:text-slate-100 focus:outline-none"
      />
    </div>
  );

  return (
    <section
      aria-label="Geometry Solver"
      className="bg-white dark:bg-[#121721] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-5"
    >
      {/* Category & Shape Selection */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            aria-label="Geometry categories"
            className="inline-flex items-center p-0.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg max-w-full overflow-x-auto no-scrollbar"
          >
            {(
              [
                { id: '2d', label: '2D Planar' },
                { id: '3d', label: '3D Solids' },
                { id: 'coordinate', label: 'Coordinate' },
              ] as const
            ).map((cat) => (
              <button
                key={cat.id}
                type="button"
                data-ui-only="true"
                role="tab"
                aria-selected={category === cat.id}
                onClick={() => handleCategoryChange(cat.id)}
                className={`px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  category === cat.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Interactive shapes, solids & formulas
          </span>
        </div>

        <div className="flex sm:flex-wrap items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full pb-1 sm:pb-0">
          {visibleShapes.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setShapeId(s.id)}
              className={`px-3 py-1.5 min-h-[44px] sm:min-h-0 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                shapeId === s.id
                  ? 'bg-amber-600 border-amber-600 text-white'
                  : 'bg-slate-50 dark:bg-slate-900/70 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Dynamic Parameter Inputs */}
      <div className="space-y-3">
        {shapeId === 'right-triangle' && (
          <>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'legs', label: 'Legs a & b' },
                  { id: 'leg-hyp', label: 'Leg a & Hypotenuse c' },
                  { id: 'leg-angle', label: 'Leg a & Angle α°' },
                  { id: 'hyp-angle', label: 'Hypotenuse c & Angle α°' },
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setRtMode(m.id)}
                  className={`px-2.5 py-1 min-h-[40px] sm:min-h-0 text-xs rounded border transition-colors ${
                    rtMode === m.id
                      ? 'border-amber-500 text-amber-700 dark:text-amber-400 bg-amber-50/70 dark:bg-amber-950/30 font-medium'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {renderNumberField(
                'rt-v1',
                rtMode === 'hyp-angle' ? 'Hypotenuse c' : 'Leg a',
                rtV1,
                setRtV1
              )}
              {renderNumberField(
                'rt-v2',
                rtMode === 'legs'
                  ? 'Leg b'
                  : rtMode === 'leg-hyp'
                  ? 'Hypotenuse c'
                  : 'Angle α (degrees)',
                rtV2,
                setRtV2
              )}
            </div>
          </>
        )}

        {shapeId === 'triangle-sss' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {renderNumberField('sss-a', 'Side a', sssA, setSssA)}
            {renderNumberField('sss-b', 'Side b', sssB, setSssB)}
            {renderNumberField('sss-c', 'Side c', sssC, setSssC)}
          </div>
        )}

        {shapeId === 'circle' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800">
              <label
                htmlFor="circle-by"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Known Parameter
              </label>
              <select
                id="circle-by"
                value={circleBy}
                onChange={(e) =>
                  setCircleBy(
                    e.target.value as 'radius' | 'diameter' | 'circumference' | 'area'
                  )
                }
                className="w-full min-h-[44px] sm:min-h-0 bg-transparent text-base sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none py-1"
              >
                <option value="radius" className="dark:bg-slate-900">Radius r</option>
                <option value="diameter" className="dark:bg-slate-900">Diameter d</option>
                <option value="circumference" className="dark:bg-slate-900">Circumference C</option>
                <option value="area" className="dark:bg-slate-900">Area A</option>
              </select>
            </div>
            {renderNumberField('circle-val', `Value (${circleBy})`, circleVal, setCircleVal)}
            {renderNumberField('circle-deg', 'Sector Angle θ°', circleDeg, setCircleDeg)}
          </div>
        )}

        {shapeId === 'rectangle' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {renderNumberField('rect-w', 'Width w', rectW, setRectW)}
            {renderNumberField('rect-h', 'Height h', rectH, setRectH)}
          </div>
        )}

        {shapeId === 'trapezoid' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {renderNumberField('trap-a', 'Top Base a', trapA, setTrapA)}
            {renderNumberField('trap-b', 'Bottom Base b', trapB, setTrapB)}
            {renderNumberField('trap-h', 'Height h', trapH, setTrapH)}
          </div>
        )}

        {shapeId === 'polygon' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {renderNumberField('poly-n', 'Sides n (3–100)', polyN, setPolyN)}
            {renderNumberField('poly-s', 'Side Length s', polyS, setPolyS)}
          </div>
        )}

        {shapeId === 'sphere' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-lg bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-slate-800">
              <label
                htmlFor="sphere-by"
                className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1"
              >
                Known Parameter
              </label>
              <select
                id="sphere-by"
                value={sphereBy}
                onChange={(e) =>
                  setSphereBy(e.target.value as 'radius' | 'surface' | 'volume')
                }
                className="w-full min-h-[44px] sm:min-h-0 bg-transparent text-base sm:text-sm font-semibold text-slate-900 dark:text-slate-100 focus:outline-none py-1"
              >
                <option value="radius" className="dark:bg-slate-900">Radius r</option>
                <option value="surface" className="dark:bg-slate-900">Surface Area S</option>
                <option value="volume" className="dark:bg-slate-900">Volume V</option>
              </select>
            </div>
            {renderNumberField('sphere-val', `Value (${sphereBy})`, sphereVal, setSphereVal)}
          </div>
        )}

        {(shapeId === 'cylinder' || shapeId === 'cone') && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {renderNumberField('cyl-r', 'Base Radius r', cylR, setCylR)}
            {renderNumberField('cyl-h', 'Height h', cylH, setCylH)}
          </div>
        )}

        {shapeId === 'prism' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {renderNumberField('prism-l', 'Length l', prismL, setPrismL)}
            {renderNumberField('prism-w', 'Width w', prismW, setPrismW)}
            {renderNumberField('prism-h', 'Height h', prismH, setPrismH)}
          </div>
        )}

        {shapeId === 'coordinate-line' && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {renderNumberField('coord-x1', 'x₁', cx1, setCx1)}
            {renderNumberField('coord-y1', 'y₁', cy1, setCy1)}
            {renderNumberField('coord-x2', 'x₂', cx2, setCx2)}
            {renderNumberField('coord-y2', 'y₂', cy2, setCy2)}
          </div>
        )}
      </div>

      {/* Results + Diagram */}
      {outcome.error ? (
        <div className="p-4 rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 text-xs font-medium text-rose-700 dark:text-rose-300">
          {outcome.error}
        </div>
      ) : (
        outcome.solution && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch">
              {/* Computed Metrics */}
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1119] space-y-2.5 flex flex-col justify-between">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Computed Dimensions & Measures
                  </p>
                  <button
                    type="button"
                    onClick={handleLog}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 min-h-[40px] sm:min-h-0 text-xs font-medium rounded-md bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-slate-950 transition-colors whitespace-nowrap"
                  >
                    {logged ? <Check className="w-3 h-3" /> : <BookmarkPlus className="w-3 h-3" />}
                    <span>{logged ? 'Logged' : 'Log'}</span>
                  </button>
                </div>

                <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                  {outcome.solution.metrics.map((m) => (
                    <div
                      key={m.label}
                      className="py-2 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <span className="text-xs text-slate-600 dark:text-slate-400 block">
                          {m.label}
                        </span>
                        {m.formula && (
                          <span className="text-[11px] font-mono text-slate-400 dark:text-slate-500 break-words">
                            {m.formula}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0 min-w-0">
                        <span className="font-mono tabular-nums text-sm font-semibold text-slate-900 dark:text-slate-100 text-right break-all">
                          {m.value}
                        </span>
                        {m.numericValue !== undefined && (
                          <button
                            type="button"
                            onClick={() => onSendToCalculator(m.numericValue!)}
                            title="Use in Calculator"
                            aria-label={`Use ${m.label} in Calculator`}
                            className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1 rounded text-slate-400 hover:text-amber-600 dark:hover:text-amber-400"
                          >
                            <Calculator className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          data-ui-only="true"
                          onClick={() => handleCopy(m.label, m.value)}
                          title="Copy value"
                          aria-label={`Copy ${m.label} value`}
                          className="min-h-[40px] min-w-[40px] sm:min-h-0 sm:min-w-0 flex items-center justify-center p-1 rounded text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                        >
                          {copiedKey === m.label ? (
                            <Check className="w-3.5 h-3.5 sm:w-3 sm:h-3 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 sm:w-3 sm:h-3" />
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Blueprint Schematic */}
              <ShapeBlueprint solution={outcome.solution} />
            </div>

            {/* Formulas & Steps */}
            <StepByStepPanel
              title="Formulas & Step-by-Step Derivation"
              steps={outcome.solution.steps.map((s, idx) => {
                const colonIdx = s.indexOf(': ');
                if (colonIdx > 0 && colonIdx < 36) {
                  return {
                    title: s.slice(0, colonIdx),
                    detail: s.slice(colonIdx + 2),
                  };
                }
                return {
                  title: `Derivation Step ${idx + 1}`,
                  detail: s,
                };
              })}
            />
          </div>
        )
      )}
    </section>
  );
}
