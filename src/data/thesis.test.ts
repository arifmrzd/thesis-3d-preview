import test from 'node:test';
import assert from 'node:assert/strict';
import { computeDimensions, DEFAULT_CONFIG } from './thesis.ts';

test('235 halaman cetak satu sisi = 235 lembar, total sekitar 28,5 mm', () => {
  const d = computeDimensions(DEFAULT_CONFIG);
  assert.equal(d.sheets, 235);
  assert.equal(d.totalMm.toFixed(1), '28.5');
});

test('cetak bolak-balik membulatkan ke atas: 235 halaman = 118 lembar', () => {
  const d = computeDimensions({ ...DEFAULT_CONFIG, printMode: 'duplex' });
  assert.equal(d.sheets, 118);
  assert.equal(d.totalMm.toFixed(1), '16.8');
});
