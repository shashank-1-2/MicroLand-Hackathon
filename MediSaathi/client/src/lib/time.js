import { formatInTimeZone } from 'date-fns-tz';
import { hi as hiLocale } from 'date-fns/locale';
import { TZ_DEFAULT } from '@ms/shared';

/** "20:15" → "8:15 PM" (12-hour with AM/PM in both languages, common in India). */
export function hhmmTo12(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  const suffix = h < 12 ? 'AM' : 'PM';
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Date → "8:15 PM" in the user's timezone. */
export const time12 = (date, tz = TZ_DEFAULT) => formatInTimeZone(date, tz, 'h:mm a');

/** Date → "HH:mm" in the user's timezone. */
export const localHHmm = (date, tz = TZ_DEFAULT) => formatInTimeZone(date, tz, 'HH:mm');

/** Date → "Saturday, 28 November" / "शनिवार, 28 नवंबर" (digits stay Latin). */
export function longDate(date, tz = TZ_DEFAULT, lang = 'en') {
  const opt = lang === 'hi' ? { locale: hiLocale } : undefined;
  return `${formatInTimeZone(date, tz, 'EEEE', opt)}, ${formatInTimeZone(date, tz, 'd')} ${formatInTimeZone(date, tz, 'MMMM', opt)}`;
}

/** i18n key for the greeting by local hour. */
export function greetingKey(date = new Date(), tz = TZ_DEFAULT) {
  const h = Number(formatInTimeZone(date, tz, 'H'));
  if (h < 12) return 'greet.morning';
  if (h < 17) return 'greet.afternoon';
  return 'greet.evening';
}

/** i18n key for a meal relation. */
export const foodKey = (rel) => `food.${['before', 'after', 'any'].includes(rel) ? rel : 'any'}`;

/** "2026-11-28" → "28 Nov 2026" / "28 नव॰ 2026" (calendar date, no timezone shift). */
export function shortDate(dateStr, lang = 'en') {
  const opt = lang === 'hi' ? { locale: hiLocale } : undefined;
  return formatInTimeZone(new Date(`${dateStr}T12:00:00Z`), 'UTC', 'd MMM yyyy', opt);
}
