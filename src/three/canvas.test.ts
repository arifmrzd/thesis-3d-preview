import assert from 'node:assert/strict';
import test from 'node:test';
import { inkFor } from './canvas.ts';

test('dark covers get silver print', () => {
  for (const cover of ['#0066FF', '#000000', '#7A1F2B', '#0B3D2E']) assert.equal(inkFor(cover), '#EDF0F5', cover);
});

test('light covers get charcoal print', () => {
  for (const cover of ['#FFFFFF', '#FFD400', '#F5F0E1', '#BFD9FF']) assert.equal(inkFor(cover), '#1B2130', cover);
});
