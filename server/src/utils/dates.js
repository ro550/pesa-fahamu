const TIMEZONE = 'Africa/Nairobi';

// Get today's date using the Nairobi timezone.
export function todayInNairobi() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TIMEZONE });
}

// Get the current month in YYYY-MM format.
export function currentMonth() {
  return todayInNairobi().slice(0, 7);
}

// Calculate the start and end dates of a given month.
export function monthRange(month) {
  const [year, mon] = month.split('-').map(Number);
  return {
    start: new Date(Date.UTC(year, mon - 1, 1)),
    end: new Date(Date.UTC(year, mon, 1)),
  };
}

// Calculate the total number of days in a given month.
export function daysInMonth(month) {
  const { start, end } = monthRange(month);
  return Math.round((end - start) / 86_400_000);
}

// Move forward or backward by a specified number of months.
export function addMonths(month, n) {
  const [year, mon] = month.split('-').map(Number);
  return new Date(Date.UTC(year, mon - 1 + n, 1)).toISOString().slice(0, 7);
}