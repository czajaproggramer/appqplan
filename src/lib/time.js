// Times are quarter-hour indexes: 0 = 00:00, 95 = 23:45, 96 = midnight at the end of the day.

const pad2 = (n) => String(n).padStart(2, '0');

// 24h: "09:30". 12h: "9:30am", "9am".
export function formatClock(h, m, format) {
  if (format === '24h') return `${pad2(h)}:${pad2(m)}`;
  const suffix = h < 12 ? 'am' : 'pm';
  const h12 = h % 12 || 12;
  return m ? `${h12}:${pad2(m)}${suffix}` : `${h12}${suffix}`;
}
export const formatQuarter = (q, format) => formatClock(Math.floor(q / 4) % 24, (q % 4) * 15, format);
export const formatRange = (start, end, format) => `${formatQuarter(start, format)} – ${formatQuarter(end, format)}`;

const dateFormat = new Intl.DateTimeFormat('en-GB', {
  weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
});
export const formatDate = (date) => dateFormat.format(date);

// YYYY-MM-DD in local time, not UTC.
export const dayKey = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
export const startOfDay = (date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
export const addDays = (date, n) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + n);
export const isSameDay = (a, b) => dayKey(a) === dayKey(b);
