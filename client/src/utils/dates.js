
// Get today's date in YYYY-MM-DD format using the user's local time zone.
export function todayString() {
  return new Date().toLocaleDateString('en-CA');
}

// Get the current month in YYYY-MM format.
export function currentMonthString() {
  return todayString().slice(0, 7);
}

// Convert a YYYY-MM value into a full month and year (e.g. December 2026).
export function formatMonth(month) {
  return new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
}

// Return the abbreviated month name (e.g. Dec).
export function shortMonth(month) {
  return new Date(`${month}-01T00:00:00`).toLocaleDateString('en-GB', { month: 'short' });
}

// Format a YYYY-MM-DD date into a readable format (e.g. 1 Dec 2026).
export function formatDate(date) {
  return new Date(`${date}T00:00:00`).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}
