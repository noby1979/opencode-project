import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseNumberList,
  mean,
  percentile,
  popStdDev,
  zScore,
  frequencyTable,
  histogram,
} from './statistics.ts';

test('parseNumberList splits on commas / spaces / semicolons', () => {
  assert.deepEqual(parseNumberList('1, 2 3;4'), [1, 2, 3, 4]);
  assert.deepEqual(parseNumberList('  '), []);
  assert.throws(() => parseNumberList('1, foo, 3'));
});

test('mean', () => {
  assert.equal(mean([1, 2, 3, 4]), 2.5);
  assert.ok(Number.isNaN(mean([])));
});

test('percentile linear interpolation (R-7)', () => {
  const xs = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.equal(percentile(xs, 0), 1);
  assert.equal(percentile(xs, 100), 10);
  assert.equal(percentile(xs, 50), 5.5);
  // P25 of 1..10 -> rank 2.25 -> 3 + 0.25*(4-3) = 3.25
  assert.ok(Math.abs(percentile(xs, 25) - 3.25) < 1e-9);
  assert.ok(Math.abs(percentile(xs, 75) - 7.75) < 1e-9);
});

test('popStdDev', () => {
  assert.equal(popStdDev([2, 2, 2]), 0);
  assert.ok(Math.abs(popStdDev([1, 2, 3, 4, 5]) - Math.sqrt(2)) < 1e-9);
});

test('zScore', () => {
  assert.equal(zScore(10, 5, 2), 2.5);
  assert.ok(Number.isNaN(zScore(10, 5, 0)));
});

test('frequencyTable', () => {
  const rows = frequencyTable([4, 4, 4, 2, 7, 2, 9, 4, 7, 2]);
  // sorted distinct: 2(3),4(4),7(2),9(1)
  assert.deepEqual(rows.map((r) => r.value), [2, 4, 7, 9]);
  assert.deepEqual(rows.map((r) => r.count), [3, 4, 2, 1]);
  assert.deepEqual(rows.map((r) => r.cumFreq), [3, 7, 9, 10]);
  assert.ok(Math.abs(rows[0].relFreq - 0.3) < 1e-9);
});

test('histogram equal width + max edge in last bin', () => {
  const bins = histogram([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 5);
  assert.equal(bins.length, 5);
  assert.equal(bins.reduce((s, b) => s + b.count, 0), 11);
  // max value 10 must land in last bin
  assert.ok(bins[bins.length - 1].count >= 1);
  // densities integrate to ~1
  const area = bins.reduce((s, b) => s + b.density * (b.hi - b.lo), 0);
  assert.ok(Math.abs(area - 1) < 1e-9, `area=${area}`);
});

test('histogram identical values', () => {
  const bins = histogram([3, 3, 3], 4);
  assert.equal(bins.length, 1);
  assert.equal(bins[0].count, 3);
});

test('histogram empty', () => {
  assert.deepEqual(histogram([]), []);
});
