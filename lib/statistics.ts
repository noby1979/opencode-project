// ============================================================================
// STATISTICS HELPERS
//
// Pure numeric helpers that complement analyzeStatistics() in lib/advanced-math.
// Descriptive stats reuse analyzeStatistics; these add percentiles, z-scores,
// frequency tables and histograms for the Statistics workspace.
// ============================================================================

/** Parse a free-form list of numbers separated by commas / spaces / semicolons. */
export function parseNumberList(raw: string): number[] {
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

export function sortedCopy(xs: number[]): number[] {
  return [...xs].sort((a, b) => a - b);
}

export function mean(xs: number[]): number {
  if (xs.length === 0) return NaN;
  return xs.reduce((a, b) => a + b, 0) / xs.length;
}

/**
 * Percentile with linear interpolation (the "R-7" / NumPy default method).
 * p in [0,100]. Returns NaN for empty input.
 */
export function percentile(xs: number[], p: number): number {
  if (xs.length === 0) return NaN;
  const sorted = sortedCopy(xs);
  if (sorted.length === 1) return sorted[0];
  const clamped = Math.max(0, Math.min(100, p));
  const rank = (clamped / 100) * (sorted.length - 1);
  const lo = Math.floor(rank);
  const hi = Math.ceil(rank);
  if (lo === hi) return sorted[lo];
  const frac = rank - lo;
  return sorted[lo] + (sorted[hi] - sorted[lo]) * frac;
}

/** Population standard deviation. */
export function popStdDev(xs: number[]): number {
  if (xs.length === 0) return NaN;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((acc, v) => acc + (v - m) ** 2, 0) / xs.length);
}

/** z-score of value v given mean & standard deviation. */
export function zScore(v: number, m: number, sd: number): number {
  if (sd === 0 || !Number.isFinite(sd)) return NaN;
  return (v - m) / sd;
}

export interface FrequencyRow {
  value: number;
  count: number;
  /** count / n */
  relFreq: number;
  /** running total count */
  cumFreq: number;
}

/** Frequency table over distinct sorted values. */
export function frequencyTable(xs: number[]): FrequencyRow[] {
  const n = xs.length;
  const sorted = sortedCopy(xs);
  const rows: FrequencyRow[] = [];
  let i = 0;
  let cum = 0;
  while (i < sorted.length) {
    let j = i;
    while (j < sorted.length && sorted[j] === sorted[i]) j++;
    const count = j - i;
    cum += count;
    rows.push({ value: sorted[i], count, relFreq: n > 0 ? count / n : 0, cumFreq: cum });
    i = j;
  }
  return rows;
}

export interface HistogramBin {
  /** inclusive lower edge */
  lo: number;
  /** exclusive upper edge (inclusive for the final bin) */
  hi: number;
  count: number;
  /** count / n */
  density: number;
}

/**
 * Equal-width histogram. If binCount omitted, uses Sturges' rule.
 * Values equal to the max edge are included in the last bin.
 */
export function histogram(xs: number[], binCount?: number): HistogramBin[] {
  if (xs.length === 0) return [];
  const sorted = sortedCopy(xs);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const n = xs.length;

  if (min === max) {
    // all identical: single bin of width 1 centered on value
    return [{ lo: min - 0.5, hi: max + 0.5, count: n, density: n / 1 / n }];
  }

  const k =
    binCount && binCount > 0
      ? Math.max(1, Math.trunc(binCount))
      : Math.max(1, Math.ceil(Math.log2(n) + 1)); // Sturges
  const width = (max - min) / k;
  const bins: HistogramBin[] = [];
  for (let b = 0; b < k; b++) {
    const lo = min + b * width;
    const hi = b === k - 1 ? max : lo + width;
    bins.push({ lo, hi, count: 0, density: 0 });
  }
  for (const v of xs) {
    let idx = Math.floor((v - min) / width);
    if (idx < 0) idx = 0;
    if (idx >= k) idx = k - 1; // max edge -> last bin
    bins[idx].count++;
  }
  for (const bin of bins) bin.density = bin.count / (n * width);
  return bins;
}
