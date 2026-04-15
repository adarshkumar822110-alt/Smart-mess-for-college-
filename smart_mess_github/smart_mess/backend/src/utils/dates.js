/**
 * IST-aware date helpers.
 *
 * Vercel (and most cloud hosts) run in UTC. Using `new Date()` with
 * `setHours(0,0,0,0)` gives UTC midnight, which is 5h30m behind IST midnight.
 * All "today / tomorrow / start-of-day" boundaries must be anchored to IST.
 */

const TZ = 'Asia/Kolkata';

/**
 * Returns the current date as a 'YYYY-MM-DD' string in IST.
 */
function todayIST() {
  return new Date().toLocaleDateString('en-CA', { timeZone: TZ });
}

/**
 * Given a 'YYYY-MM-DD' string, returns { start, end } Date objects that
 * span the full IST calendar day (00:00:00 to 23:59:59.999 IST).
 */
function istDayBounds(dateStr) {
  return {
    start: new Date(`${dateStr}T00:00:00+05:30`),
    end:   new Date(`${dateStr}T23:59:59.999+05:30`),
  };
}

/**
 * Parses a 'YYYY-MM-DD' string as the start of that IST day (00:00 IST).
 * Use instead of `new Date(dateStr)` which parses YYYY-MM-DD as UTC midnight.
 */
function parseISTDate(dateStr) {
  return new Date(`${dateStr}T00:00:00+05:30`);
}

/**
 * Adds `n` calendar days to a 'YYYY-MM-DD' string and returns a new
 * 'YYYY-MM-DD' string (still in IST).
 */
function addDaysToIST(dateStr, n) {
  // Anchor to noon IST so DST edge-cases (if ever relevant) can't shift the date.
  const d = new Date(`${dateStr}T12:00:00+05:30`);
  d.setDate(d.getDate() + n);
  return d.toLocaleDateString('en-CA', { timeZone: TZ });
}

/**
 * Returns the hour (0-23) and minute (0-59) of a Date object in IST.
 * Use instead of date.getHours() / date.getMinutes() on the server (UTC).
 */
function getISTHourMinute(date) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    hour:   '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(date);
  const hour   = parseInt(parts.find(p => p.type === 'hour').value,   10);
  const minute = parseInt(parts.find(p => p.type === 'minute').value, 10);
  return { hour, minute };
}

module.exports = { todayIST, istDayBounds, parseISTDate, addDaysToIST, getISTHourMinute };
