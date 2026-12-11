// Shared formatting so every page shows numbers, money and dates the same way.

export const formatNumber = (value) => Number(value || 0).toLocaleString('en-US');

export const formatTaka = (value) =>
  `৳ ${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

// The API sends naive UTC timestamps (no zone). Treat them as UTC, then the browser shows local time.
export function parseServerDate(value) {
  if (!value) return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  let text = String(value).replace(/(\.\d{3})\d+/, '$1');
  if (!/([zZ]|[+-]\d{2}:?\d{2})$/.test(text)) text += 'Z';
  const date = new Date(text);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value, { time = false } = {}) {
  const date = parseServerDate(value);
  if (!date) return '-';
  return date.toLocaleString(
    'en-GB',
    time
      ? { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { day: '2-digit', month: 'short', year: 'numeric' }
  );
}

export function dayKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

// Oldest to newest, one entry per calendar day, ending today.
export function lastDays(count) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const days = [];
  for (let i = count - 1; i >= 0; i -= 1) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    days.push({ key: dayKey(date), date });
  }
  return days;
}

export function formatDayLabel(date) {
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
}

// Sums `getValue(item)` into the day buckets that `getDate(item)` falls in.
export function bucketByDay(items, days, getDate, getValue) {
  const totals = new Map(days.map((day) => [day.key, 0]));
  items.forEach((item) => {
    const date = parseServerDate(getDate(item));
    if (!date) return;
    const key = dayKey(date);
    if (totals.has(key)) totals.set(key, totals.get(key) + Number(getValue(item) || 0));
  });
  return days.map((day) => ({ key: day.key, label: formatDayLabel(day.date), value: totals.get(day.key) }));
}
