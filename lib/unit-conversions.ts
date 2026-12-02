import { cleanFloat } from './math-engine';

export interface UnitDefinition {
  id: string;
  name: string;
  symbol: string;
  /** Factor to convert 1 unit into category base unit (ignored for affine categories like temperature) */
  toBase: number;
}

export interface UnitCategory {
  id: string;
  label: string;
  baseUnitId: string;
  defaultFrom: string;
  defaultTo: string;
  units: UnitDefinition[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    label: 'Length',
    baseUnitId: 'm',
    defaultFrom: 'km',
    defaultTo: 'mi',
    units: [
      { id: 'm', name: 'Meter', symbol: 'm', toBase: 1 },
      { id: 'km', name: 'Kilometer', symbol: 'km', toBase: 1000 },
      { id: 'cm', name: 'Centimeter', symbol: 'cm', toBase: 0.01 },
      { id: 'mm', name: 'Millimeter', symbol: 'mm', toBase: 0.001 },
      { id: 'um', name: 'Micrometer', symbol: 'μm', toBase: 1e-6 },
      { id: 'nm', name: 'Nanometer', symbol: 'nm', toBase: 1e-9 },
      { id: 'mi', name: 'Mile', symbol: 'mi', toBase: 1609.344 },
      { id: 'yd', name: 'Yard', symbol: 'yd', toBase: 0.9144 },
      { id: 'ft', name: 'Foot', symbol: 'ft', toBase: 0.3048 },
      { id: 'in', name: 'Inch', symbol: 'in', toBase: 0.0254 },
      { id: 'nmi', name: 'Nautical Mile', symbol: 'nmi', toBase: 1852 },
      { id: 'au', name: 'Astronomical Unit', symbol: 'AU', toBase: 149597870700 },
      { id: 'ly', name: 'Light-Year', symbol: 'ly', toBase: 9.4607304725808e15 },
    ],
  },
  {
    id: 'mass',
    label: 'Mass',
    baseUnitId: 'kg',
    defaultFrom: 'kg',
    defaultTo: 'lb',
    units: [
      { id: 'kg', name: 'Kilogram', symbol: 'kg', toBase: 1 },
      { id: 'g', name: 'Gram', symbol: 'g', toBase: 0.001 },
      { id: 'mg', name: 'Milligram', symbol: 'mg', toBase: 1e-6 },
      { id: 'ug', name: 'Microgram', symbol: 'μg', toBase: 1e-9 },
      { id: 't', name: 'Metric Tonne', symbol: 't', toBase: 1000 },
      { id: 'lb', name: 'Pound', symbol: 'lb', toBase: 0.45359237 },
      { id: 'oz', name: 'Ounce', symbol: 'oz', toBase: 0.028349523125 },
      { id: 'st', name: 'Stone', symbol: 'st', toBase: 6.35029318 },
      { id: 'amu', name: 'Atomic Mass Unit', symbol: 'u', toBase: 1.6605390666e-27 },
    ],
  },
  {
    id: 'temperature',
    label: 'Temperature',
    baseUnitId: 'K',
    defaultFrom: 'C',
    defaultTo: 'F',
    units: [
      { id: 'C', name: 'Celsius', symbol: '°C', toBase: 1 },
      { id: 'F', name: 'Fahrenheit', symbol: '°F', toBase: 1 },
      { id: 'K', name: 'Kelvin', symbol: 'K', toBase: 1 },
      { id: 'R', name: 'Rankine', symbol: '°R', toBase: 1 },
    ],
  },
  {
    id: 'area',
    label: 'Area',
    baseUnitId: 'm2',
    defaultFrom: 'm2',
    defaultTo: 'ft2',
    units: [
      { id: 'm2', name: 'Square Meter', symbol: 'm²', toBase: 1 },
      { id: 'km2', name: 'Square Kilometer', symbol: 'km²', toBase: 1e6 },
      { id: 'cm2', name: 'Square Centimeter', symbol: 'cm²', toBase: 1e-4 },
      { id: 'mm2', name: 'Square Millimeter', symbol: 'mm²', toBase: 1e-6 },
      { id: 'ha', name: 'Hectare', symbol: 'ha', toBase: 10000 },
      { id: 'acre', name: 'Acre', symbol: 'ac', toBase: 4046.8564224 },
      { id: 'ft2', name: 'Square Foot', symbol: 'ft²', toBase: 0.09290304 },
      { id: 'in2', name: 'Square Inch', symbol: 'in²', toBase: 0.00064516 },
      { id: 'mi2', name: 'Square Mile', symbol: 'mi²', toBase: 2589988.110336 },
    ],
  },
  {
    id: 'volume',
    label: 'Volume',
    baseUnitId: 'L',
    defaultFrom: 'L',
    defaultTo: 'gal',
    units: [
      { id: 'L', name: 'Liter', symbol: 'L', toBase: 1 },
      { id: 'mL', name: 'Milliliter', symbol: 'mL', toBase: 0.001 },
      { id: 'm3', name: 'Cubic Meter', symbol: 'm³', toBase: 1000 },
      { id: 'cm3', name: 'Cubic Centimeter', symbol: 'cm³', toBase: 0.001 },
      { id: 'gal', name: 'US Gallon', symbol: 'gal', toBase: 3.785411784 },
      { id: 'qt', name: 'US Quart', symbol: 'qt', toBase: 0.946352946 },
      { id: 'pt', name: 'US Pint', symbol: 'pt', toBase: 0.473176473 },
      { id: 'cup', name: 'US Cup', symbol: 'cup', toBase: 0.2365882365 },
      { id: 'floz', name: 'US Fluid Ounce', symbol: 'fl oz', toBase: 0.0295735295625 },
      { id: 'tbsp', name: 'Tablespoon', symbol: 'tbsp', toBase: 0.01478676478125 },
      { id: 'tsp', name: 'Teaspoon', symbol: 'tsp', toBase: 0.00492892159375 },
    ],
  },
  {
    id: 'speed',
    label: 'Speed',
    baseUnitId: 'mps',
    defaultFrom: 'kmh',
    defaultTo: 'mph',
    units: [
      { id: 'mps', name: 'Meters / Second', symbol: 'm/s', toBase: 1 },
      { id: 'kmh', name: 'Kilometers / Hour', symbol: 'km/h', toBase: 1 / 3.6 },
      { id: 'mph', name: 'Miles / Hour', symbol: 'mph', toBase: 0.44704 },
      { id: 'kn', name: 'Knot', symbol: 'kn', toBase: 1852 / 3600 },
      { id: 'fps', name: 'Feet / Second', symbol: 'ft/s', toBase: 0.3048 },
      { id: 'mach', name: 'Mach (Sea Level)', symbol: 'Ma', toBase: 340.29 },
      { id: 'c', name: 'Speed of Light', symbol: 'c', toBase: 299792458 },
    ],
  },
  {
    id: 'time',
    label: 'Time',
    baseUnitId: 's',
    defaultFrom: 'h',
    defaultTo: 's',
    units: [
      { id: 's', name: 'Second', symbol: 's', toBase: 1 },
      { id: 'ms', name: 'Millisecond', symbol: 'ms', toBase: 0.001 },
      { id: 'us', name: 'Microsecond', symbol: 'μs', toBase: 1e-6 },
      { id: 'ns', name: 'Nanosecond', symbol: 'ns', toBase: 1e-9 },
      { id: 'min', name: 'Minute', symbol: 'min', toBase: 60 },
      { id: 'h', name: 'Hour', symbol: 'h', toBase: 3600 },
      { id: 'd', name: 'Day', symbol: 'd', toBase: 86400 },
      { id: 'wk', name: 'Week', symbol: 'wk', toBase: 604800 },
      { id: 'yr', name: 'Julian Year', symbol: 'yr', toBase: 31557600 },
    ],
  },
  {
    id: 'energy',
    label: 'Energy',
    baseUnitId: 'J',
    defaultFrom: 'kJ',
    defaultTo: 'kcal',
    units: [
      { id: 'J', name: 'Joule', symbol: 'J', toBase: 1 },
      { id: 'kJ', name: 'Kilojoule', symbol: 'kJ', toBase: 1000 },
      { id: 'MJ', name: 'Megajoule', symbol: 'MJ', toBase: 1e6 },
      { id: 'cal', name: 'Calorie (th)', symbol: 'cal', toBase: 4.184 },
      { id: 'kcal', name: 'Kilocalorie', symbol: 'kcal', toBase: 4184 },
      { id: 'Wh', name: 'Watt-Hour', symbol: 'Wh', toBase: 3600 },
      { id: 'kWh', name: 'Kilowatt-Hour', symbol: 'kWh', toBase: 3.6e6 },
      { id: 'eV', name: 'Electronvolt', symbol: 'eV', toBase: 1.602176634e-19 },
      { id: 'BTU', name: 'British Thermal Unit', symbol: 'BTU', toBase: 1055.05585262 },
    ],
  },
  {
    id: 'pressure',
    label: 'Pressure',
    baseUnitId: 'Pa',
    defaultFrom: 'atm',
    defaultTo: 'psi',
    units: [
      { id: 'Pa', name: 'Pascal', symbol: 'Pa', toBase: 1 },
      { id: 'kPa', name: 'Kilopascal', symbol: 'kPa', toBase: 1000 },
      { id: 'MPa', name: 'Megapascal', symbol: 'MPa', toBase: 1e6 },
      { id: 'bar', name: 'Bar', symbol: 'bar', toBase: 100000 },
      { id: 'mbar', name: 'Millibar', symbol: 'mbar', toBase: 100 },
      { id: 'atm', name: 'Atmosphere', symbol: 'atm', toBase: 101325 },
      { id: 'psi', name: 'Pound / Sq Inch', symbol: 'psi', toBase: 6894.757293168 },
      { id: 'mmHg', name: 'Millimeter of Hg', symbol: 'mmHg', toBase: 133.322387415 },
    ],
  },
  {
    id: 'data',
    label: 'Data',
    baseUnitId: 'B',
    defaultFrom: 'GB',
    defaultTo: 'GiB',
    units: [
      { id: 'B', name: 'Byte', symbol: 'B', toBase: 1 },
      { id: 'KB', name: 'Kilobyte (10³)', symbol: 'KB', toBase: 1e3 },
      { id: 'MB', name: 'Megabyte (10⁶)', symbol: 'MB', toBase: 1e6 },
      { id: 'GB', name: 'Gigabyte (10⁹)', symbol: 'GB', toBase: 1e9 },
      { id: 'TB', name: 'Terabyte (10¹²)', symbol: 'TB', toBase: 1e12 },
      { id: 'KiB', name: 'Kibibyte (2¹⁰)', symbol: 'KiB', toBase: 1024 },
      { id: 'MiB', name: 'Mebibyte (2²⁰)', symbol: 'MiB', toBase: 1048576 },
      { id: 'GiB', name: 'Gibibyte (2³⁰)', symbol: 'GiB', toBase: 1073741824 },
      { id: 'TiB', name: 'Tebibyte (2⁴⁰)', symbol: 'TiB', toBase: 1099511627776 },
      { id: 'bit', name: 'Bit', symbol: 'bit', toBase: 0.125 },
      { id: 'Mbit', name: 'Megabit', symbol: 'Mb', toBase: 125000 },
      { id: 'Gbit', name: 'Gigabit', symbol: 'Gb', toBase: 125000000 },
    ],
  },
  {
    id: 'angle',
    label: 'Angle',
    baseUnitId: 'deg',
    defaultFrom: 'deg',
    defaultTo: 'rad',
    units: [
      { id: 'deg', name: 'Degree', symbol: '°', toBase: 1 },
      { id: 'rad', name: 'Radian', symbol: 'rad', toBase: 180 / Math.PI },
      { id: 'grad', name: 'Gradian', symbol: 'grad', toBase: 0.9 },
      { id: 'arcmin', name: 'Arcminute', symbol: '′', toBase: 1 / 60 },
      { id: 'arcsec', name: 'Arcsecond', symbol: '″', toBase: 1 / 3600 },
      { id: 'rev', name: 'Revolution', symbol: 'rev', toBase: 360 },
    ],
  },
  {
    id: 'force',
    label: 'Force',
    baseUnitId: 'N',
    defaultFrom: 'N',
    defaultTo: 'lbf',
    units: [
      { id: 'N', name: 'Newton', symbol: 'N', toBase: 1 },
      { id: 'kN', name: 'Kilonewton', symbol: 'kN', toBase: 1000 },
      { id: 'dyn', name: 'Dyne', symbol: 'dyn', toBase: 1e-5 },
      { id: 'lbf', name: 'Pound-Force', symbol: 'lbf', toBase: 4.4482216152605 },
      { id: 'kgf', name: 'Kilogram-Force', symbol: 'kgf', toBase: 9.80665 },
    ],
  },
  {
    id: 'power',
    label: 'Power',
    baseUnitId: 'W',
    defaultFrom: 'kW',
    defaultTo: 'hp',
    units: [
      { id: 'W', name: 'Watt', symbol: 'W', toBase: 1 },
      { id: 'kW', name: 'Kilowatt', symbol: 'kW', toBase: 1000 },
      { id: 'MW', name: 'Megawatt', symbol: 'MW', toBase: 1e6 },
      { id: 'hp', name: 'Horsepower (mech)', symbol: 'hp', toBase: 745.69987158227 },
      { id: 'btuh', name: 'BTU / Hour', symbol: 'BTU/h', toBase: 0.29307107017 },
    ],
  },
  {
    id: 'frequency',
    label: 'Frequency',
    baseUnitId: 'Hz',
    defaultFrom: 'MHz',
    defaultTo: 'Hz',
    units: [
      { id: 'Hz', name: 'Hertz', symbol: 'Hz', toBase: 1 },
      { id: 'kHz', name: 'Kilohertz', symbol: 'kHz', toBase: 1e3 },
      { id: 'MHz', name: 'Megahertz', symbol: 'MHz', toBase: 1e6 },
      { id: 'GHz', name: 'Gigahertz', symbol: 'GHz', toBase: 1e9 },
      { id: 'rpm', name: 'Revolutions / Min', symbol: 'rpm', toBase: 1 / 60 },
    ],
  },
];

function convertTemperature(value: number, fromId: string, toId: string): number {
  if (fromId === toId) return value;
  let kelvin: number;
  switch (fromId) {
    case 'C':
      kelvin = value + 273.15;
      break;
    case 'F':
      kelvin = ((value - 32) * 5) / 9 + 273.15;
      break;
    case 'K':
      kelvin = value;
      break;
    case 'R':
      kelvin = (value * 5) / 9;
      break;
    default:
      kelvin = value;
  }

  switch (toId) {
    case 'C':
      return cleanFloat(kelvin - 273.15);
    case 'F':
      return cleanFloat(((kelvin - 273.15) * 9) / 5 + 32);
    case 'K':
      return cleanFloat(kelvin);
    case 'R':
      return cleanFloat((kelvin * 9) / 5);
    default:
      return cleanFloat(kelvin);
  }
}

export function convertUnitValue(
  value: number,
  fromUnitId: string,
  toUnitId: string,
  categoryId: string
): number {
  if (!Number.isFinite(value)) return NaN;
  if (categoryId === 'temperature') {
    return convertTemperature(value, fromUnitId, toUnitId);
  }
  const category = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return NaN;
  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);
  if (!fromUnit || !toUnit) return NaN;
  if (fromUnitId === toUnitId) return cleanFloat(value);
  const baseValue = value * fromUnit.toBase;
  return cleanFloat(baseValue / toUnit.toBase);
}

export function formatUnitNumber(val: number): string {
  if (!Number.isFinite(val)) return '—';
  const cleaned = cleanFloat(val);
  if (cleaned === 0) return '0';
  const abs = Math.abs(cleaned);
  if (abs >= 1e11 || (abs > 0 && abs < 1e-6)) {
    const [m, e] = cleaned.toExponential(6).split('e');
    return `${m.replace(/\.?0+$/, '')}e${parseInt(e, 10) >= 0 ? '+' : ''}${parseInt(e, 10)}`;
  }
  const str = Number(cleaned.toPrecision(10)).toString();
  if (str.includes('e') || str.includes('E')) return str;
  const [intPart, decPart] = str.split('.');
  const isNeg = intPart.startsWith('-');
  const digits = isNeg ? intPart.slice(1) : intPart;
  const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${isNeg ? '-' : ''}${grouped}${decPart ? '.' + decPart : ''}`;
}

export function getConversionFormulaHint(
  fromUnitId: string,
  toUnitId: string,
  categoryId: string
): string {
  const category = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return '';
  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);
  if (!fromUnit || !toUnit) return '';

  if (categoryId === 'temperature') {
    if (fromUnitId === toUnitId) return `1 ${fromUnit.symbol} = 1 ${toUnit.symbol}`;
    if (fromUnitId === 'C' && toUnitId === 'F') return '°F = (°C × 9/5) + 32';
    if (fromUnitId === 'F' && toUnitId === 'C') return '°C = (°F − 32) × 5/9';
    if (fromUnitId === 'C' && toUnitId === 'K') return 'K = °C + 273.15';
    if (fromUnitId === 'K' && toUnitId === 'C') return '°C = K − 273.15';
    const oneVal = convertTemperature(1, fromUnitId, toUnitId);
    return `1 ${fromUnit.symbol} → ${formatUnitNumber(oneVal)} ${toUnit.symbol}`;
  }

  const ratio = convertUnitValue(1, fromUnitId, toUnitId, categoryId);
  return `1 ${fromUnit.symbol} = ${formatUnitNumber(ratio)} ${toUnit.symbol}`;
}

export interface ConversionStep {
  title: string;
  detail: string;
  expressionState?: string;
}

export function getConversionSteps(
  value: number,
  fromUnitId: string,
  toUnitId: string,
  categoryId: string
): ConversionStep[] {
  if (!Number.isFinite(value)) return [];
  const category = UNIT_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return [];
  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);
  if (!fromUnit || !toUnit) return [];

  if (fromUnit.id === toUnit.id) {
    return [
      {
        title: 'Identity conversion',
        detail: `Source and target units are both ${fromUnit.name} (${fromUnit.symbol}).`,
        expressionState: `${formatUnitNumber(value)} ${toUnit.symbol}`,
      },
    ];
  }

  if (categoryId === 'temperature') {
    const kelvin = convertTemperature(value, fromUnit.id, 'K');
    const result = convertTemperature(value, fromUnit.id, toUnit.id);
    const steps: ConversionStep[] = [];

    if (fromUnit.id === 'C' && toUnit.id === 'F') {
      steps.push({
        title: 'Apply Celsius to Fahrenheit formula',
        detail: `°F = (°C × 9/5) + 32 = (${formatUnitNumber(value)} × 1.8) + 32`,
        expressionState: `${formatUnitNumber(result)} °F`,
      });
      return steps;
    }
    if (fromUnit.id === 'F' && toUnit.id === 'C') {
      steps.push({
        title: 'Apply Fahrenheit to Celsius formula',
        detail: `°C = (°F − 32) × 5/9 = (${formatUnitNumber(value)} − 32) × 5/9`,
        expressionState: `${formatUnitNumber(result)} °C`,
      });
      return steps;
    }

    if (fromUnit.id !== 'K') {
      const toKFormula =
        fromUnit.id === 'C'
          ? `${formatUnitNumber(value)} + 273.15`
          : fromUnit.id === 'F'
          ? `(${formatUnitNumber(value)} − 32) × 5/9 + 273.15`
          : `${formatUnitNumber(value)} × 5/9`;
      steps.push({
        title: 'Convert source temperature to Kelvin (SI base)',
        detail: `K = ${toKFormula}`,
        expressionState: `${formatUnitNumber(kelvin)} K`,
      });
    }
    if (toUnit.id !== 'K') {
      const fromKFormula =
        toUnit.id === 'C'
          ? `${formatUnitNumber(kelvin)} − 273.15`
          : toUnit.id === 'F'
          ? `(${formatUnitNumber(kelvin)} − 273.15) × 9/5 + 32`
          : `${formatUnitNumber(kelvin)} × 9/5`;
      steps.push({
        title: `Convert Kelvin to ${toUnit.name}`,
        detail: `${toUnit.symbol} = ${fromKFormula}`,
        expressionState: `${formatUnitNumber(result)} ${toUnit.symbol}`,
      });
    }
    return steps;
  }

  const baseUnit =
    category.units.find((u) => u.id === category.baseUnitId) ?? category.units[0];
  const baseValue = cleanFloat(value * fromUnit.toBase);
  const result = cleanFloat(baseValue / toUnit.toBase);
  const steps: ConversionStep[] = [];

  if (fromUnit.id !== baseUnit.id) {
    steps.push({
      title: `Convert ${fromUnit.name} to base unit (${baseUnit.symbol})`,
      detail: `${formatUnitNumber(value)} ${fromUnit.symbol} × ${formatUnitNumber(fromUnit.toBase)}`,
      expressionState: `${formatUnitNumber(baseValue)} ${baseUnit.symbol}`,
    });
  } else {
    steps.push({
      title: `Input is already in base unit (${baseUnit.symbol})`,
      detail: `Base quantity = ${formatUnitNumber(baseValue)} ${baseUnit.symbol}`,
      expressionState: `${formatUnitNumber(baseValue)} ${baseUnit.symbol}`,
    });
  }

  if (toUnit.id !== baseUnit.id) {
    steps.push({
      title: `Convert ${baseUnit.symbol} to ${toUnit.name} (${toUnit.symbol})`,
      detail: `${formatUnitNumber(baseValue)} ${baseUnit.symbol} ÷ ${formatUnitNumber(toUnit.toBase)}`,
      expressionState: `${formatUnitNumber(result)} ${toUnit.symbol}`,
    });
  }

  return steps;
}
