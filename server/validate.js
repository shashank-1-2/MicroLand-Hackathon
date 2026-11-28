export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

export const isDate = (v) =>
  DATE.test(v || '') && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

const need = (ok, message) => { if (!ok) throw new HttpError(400, message); };
const text = (v) => String(v ?? '').trim().slice(0, 200);
const int = (v, min, label) => {
  const n = Number(v);
  need(Number.isInteger(n) && n >= min && n <= 100000, `${label} must be a whole number from ${min}`);
  return n;
};

export function cleanMedicine(b = {}, today) {
  const m = {
    name: text(b.name),
    dosage: text(b.dosage),
    condition: text(b.condition),
    instructions: text(b.instructions),
    times: [...new Set(Array.isArray(b.times) ? b.times : [])].sort(),
    repeat_type: b.repeat_type || 'daily',
    repeat_every: int(b.repeat_every ?? 1, 1, 'Repeat interval'),
    week_days: Array.isArray(b.week_days) ? b.week_days.map(Number) : [],
    start_date: b.start_date || today,
    end_date: b.end_date || null,
    units_per_dose: int(b.units_per_dose ?? 1, 1, 'Units per dose'),
    stock_count: int(b.stock_count ?? 0, 0, 'Stock'),
    refill_threshold: int(b.refill_threshold ?? 5, 0, 'Refill level'),
  };
  need(m.name, 'Medicine name is required');
  need(m.dosage, 'Dosage is required');
  need(m.times.length && m.times.every((t) => TIME.test(t)), 'Add at least one time (HH:MM)');
  need(['daily', 'weekly', 'monthly', 'yearly'].includes(m.repeat_type), 'Unknown repeat type');
  need(m.week_days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6), 'Invalid weekday');
  need(m.repeat_type !== 'weekly' || m.week_days.length, 'Choose at least one weekday');
  need(isDate(m.start_date), 'Invalid start date');
  need(!m.end_date || (isDate(m.end_date) && m.end_date >= m.start_date), 'End date must be after start date');
  return m;
}
