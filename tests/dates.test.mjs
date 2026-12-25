import assert from 'node:assert/strict';
import test from 'node:test';
import { dueDateRange } from '../src/data/dates.js';

test('this week includes the local Monday through Sunday, including month boundaries', () => {
  const sunday = new Date(2026, 10, 1, 23, 30);
  assert.deepEqual(dueDateRange('This week', sunday), ['2026-10-26', '2026-11-01']);
});

test('the next 14 days includes today and the next 13 days across a year boundary', () => {
  const today = new Date(2026, 11, 25, 23, 30);
  assert.deepEqual(dueDateRange('Next 14 days', today), ['2026-12-25', '2027-01-07']);
});
