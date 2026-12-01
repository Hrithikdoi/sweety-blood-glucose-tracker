export const SLOTS = {
  morning: 'Morning (fasting)',
  after_breakfast: 'After breakfast',
  after_lunch: 'After lunch',
  after_dinner: 'After dinner',
};

export const todayStr = () => new Date().toISOString().slice(0, 10); // UTC date, see README assumptions

const isValidDate = (s) =>
  typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(s + 'T00:00:00Z').toISOString().slice(0, 10) === s;

/**
 * Returns an error message, or null if the reading is valid.
 * `sameDay` = other readings (with a `slot`) already saved for that date, excluding the one being edited.
 */
export function validateReading({ date, slot, value }, sameDay = [], today = todayStr()) {
  if (value === undefined || value === null || String(value).trim() === '') return 'Please enter a glucose value.';
  const n = Number(value);
  if (!Number.isInteger(n) || n < 40 || n > 600) return 'Value must be between 40 and 600 mg/dl.';
  if (!isValidDate(date)) return 'Please choose a valid date.';
  if (date > today) return 'Date cannot be in the future.';
  if (!SLOTS[slot]) return 'Please choose a time slot.';
  if (sameDay.some((r) => r.slot === slot)) return `You already have an ${SLOTS[slot]} reading for this date.`;
  if (sameDay.length >= 4) return 'You can add only 4 readings per day.';
  return null;
}

export function stats(values) {
  if (!values.length) return { count: 0, highest: null, lowest: null, average: null };
  const sum = values.reduce((a, b) => a + b, 0);
  return {
    count: values.length,
    highest: Math.max(...values),
    lowest: Math.min(...values),
    average: Math.round((sum / values.length) * 10) / 10,
  };
}

export function reportRanges(selected) {
  const [y, m] = selected.split('-').map(Number);
  const iso = (d) => d.toISOString().slice(0, 10);
  return {
    daily: { from: selected, to: selected },
    monthToDate: { from: `${selected.slice(0, 8)}01`, to: selected },
    previousMonth: { from: iso(new Date(Date.UTC(y, m - 2, 1))), to: iso(new Date(Date.UTC(y, m - 1, 0))) },
  };
}
