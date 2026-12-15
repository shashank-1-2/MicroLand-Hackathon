import { useEffect, useMemo, useState } from 'react';
import { TZ_DEFAULT, addDaysToDateStr, localDateStr, localDayRange } from '@ms/shared';
import { useDoseEvents } from '../../hooks/useDoseEvents.js';

/** A ticking "now" (30 s) and today's local date in the patient's timezone. */
export function useNow(tz = TZ_DEFAULT) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);
  return { now, today: localDateStr(now, tz) };
}

/**
 * Patient dose events for `days` local days ending today (1 = today only).
 * @param {string} uid @param {string} today yyyy-MM-dd @param {string} tz @param {number} [days]
 */
export function usePatientDoses(uid, today, tz, days = 1) {
  const [from, to] = useMemo(() => {
    const [, end] = localDayRange(today, tz);
    const [start] = localDayRange(addDaysToDateStr(today, 1 - days), tz);
    return [start, end];
  }, [today, tz, days]);
  return useDoseEvents(uid, { from, to });
}
