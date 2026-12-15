/** "HH:mm" → minutes since midnight. */
export function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

/** minutes (any int, wraps around a day) → "HH:mm". */
export function fromMinutes(mins) {
  const m = ((mins % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function addMinutes(hhmm, delta) {
  return fromMinutes(toMinutes(hhmm) + delta);
}

/** Add days to a "yyyy-MM-dd" string (calendar arithmetic, no timezone). */
export function addDaysToDateStr(dateStr, n) {
  const [y, mo, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, mo - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/** Which part of the day a local "HH:mm" belongs to. */
export function slotOf(hhmm) {
  const m = toMinutes(hhmm);
  if (m < 12 * 60) return 'morning';
  if (m < 17 * 60) return 'afternoon';
  if (m < 21 * 60) return 'evening';
  return 'night';
}
