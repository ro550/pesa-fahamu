// Date helpers for the demo data. Dates are "YYYY-MM-DD" and months "YYYY-MM",
// worked out in Nairobi time to match the backend.
const nairobiDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Africa/Nairobi',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export const getTodayNairobi = () => nairobiDate.format(new Date());

export const getCurrentMonthNairobi = () => getTodayNairobi().slice(0, 7);

// Move a date forward or back by a number of days.
export function shiftDate(date, days) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// "2026-12", -1 -> "2026-11"
export function shiftMonth(month, delta) {
  const [year, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(year, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

// The last `count` months ending at `month`, oldest first: [m-5, ..., m-1, m].
export function getPreviousMonths(month, count) {
  return Array.from({ length: count }, (_, i) => shiftMonth(month, i - (count - 1)));
}

export function getDaysInMonth(month) {
  const [year, m] = month.split('-').map(Number);
  return new Date(Date.UTC(year, m, 0)).getUTCDate();
}