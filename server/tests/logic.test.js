import test from 'node:test';
import assert from 'node:assert/strict';
import { validateReading, stats, reportRanges } from '../src/logic.js';

const today = '2026-10-15';
const ok = { date: '2026-10-15', slot: 'after_lunch', value: 120 };

test('valid reading passes', () => assert.equal(validateReading(ok, [], today), null));
test('value required', () => {
  assert.equal(validateReading({ ...ok, value: '' }, [], today), 'Please enter a glucose value.');
  assert.equal(validateReading({ ...ok, value: undefined }, [], today), 'Please enter a glucose value.');
});
test('value range and whole number', () => {
  for (const v of [39, 601, 100.5, 'abc']) assert.equal(validateReading({ ...ok, value: v }, [], today), 'Value must be between 40 and 600 mg/dl.');
  for (const v of [40, 600]) assert.equal(validateReading({ ...ok, value: v }, [], today), null);
});
test('no future dates', () => assert.equal(validateReading({ ...ok, date: '2026-10-16' }, [], today), 'Date cannot be in the future.'));
test('one reading per slot per day', () =>
  assert.equal(validateReading(ok, [{ slot: 'after_lunch' }], today), 'You already have an After lunch reading for this date.'));
test('max 4 readings per day', () => {
  const four = ['morning', 'after_breakfast', 'after_dinner', 'x'].map((slot) => ({ slot }));
  assert.equal(validateReading(ok, four, today), 'You can add only 4 readings per day.');
});

test('stats rounds average to 1 decimal', () =>
  assert.deepEqual(stats([100, 101, 103]), { count: 3, highest: 103, lowest: 100, average: 101.3 }));
test('stats on empty list', () => assert.equal(stats([]).count, 0));

test('report ranges match the assignment example', () => {
  const r = reportRanges('2026-10-15');
  assert.deepEqual(r.daily, { from: '2026-10-15', to: '2026-10-15' });
  assert.deepEqual(r.monthToDate, { from: '2026-10-01', to: '2026-10-15' });
  assert.deepEqual(r.previousMonth, { from: '2026-09-01', to: '2026-09-30' });
});
test('previous month across year boundary and leap February', () => {
  assert.deepEqual(reportRanges('2027-01-10').previousMonth, { from: '2026-12-01', to: '2026-12-31' });
  assert.deepEqual(reportRanges('2028-03-05').previousMonth, { from: '2028-02-01', to: '2028-02-29' });
});
