import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';
import { DOSE_WINDOW_DAYS, TZ_DEFAULT } from './constants.js';
import { doseEventId } from './ids.js';
import { addDaysToDateStr } from './time.js';

/**
 * Generate pending dose events for a medicine.
 * @param {{id:string, times:string[], startDate?:string, endDate?:string|null}} med
 * @param {{from?:Date, days?:number, tz?:string, now?:Date}} [opts]
 * @returns {{id:string, medId:string, scheduledAt:Date, localDate:string, localTime:string, status:'pending', source:null}[]}
 */
export function generateDoseEvents(med, opts = {}) {
  const now = opts.now ?? new Date();
  const from = opts.from ?? now;
  const days = opts.days ?? DOSE_WINDOW_DAYS;
  const tz = opts.tz ?? TZ_DEFAULT;
  if (!med?.id) throw new Error('generateDoseEvents: med.id is required');

  const firstDay = formatInTimeZone(from, tz, 'yyyy-MM-dd');
  const out = [];
  for (let i = 0; i < days; i++) {
    const day = addDaysToDateStr(firstDay, i);
    if (med.startDate && day < med.startDate) continue;
    if (med.endDate && day > med.endDate) continue;
    for (const time of med.times || []) {
      const scheduledAt = fromZonedTime(`${day}T${time}:00`, tz);
      if (scheduledAt <= now) continue;
      out.push({
        id: doseEventId(med.id, day.replaceAll('-', ''), time.replace(':', '')),
        medId: med.id,
        scheduledAt,
        localDate: day,
        localTime: time,
        status: 'pending',
        source: null,
      });
    }
  }
  return out.sort((a, b) => a.scheduledAt - b.scheduledAt);
}

/** Today's local date "yyyy-MM-dd" in the given timezone. */
export function localDateStr(date = new Date(), tz = TZ_DEFAULT) {
  return formatInTimeZone(date, tz, 'yyyy-MM-dd');
}

/** UTC instants for the start/end of a local day: [start, end). */
export function localDayRange(dateStr, tz = TZ_DEFAULT) {
  return [fromZonedTime(`${dateStr}T00:00:00`, tz), fromZonedTime(`${addDaysToDateStr(dateStr, 1)}T00:00:00`, tz)];
}
