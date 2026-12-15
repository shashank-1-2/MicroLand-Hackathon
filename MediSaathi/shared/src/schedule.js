import { DEFAULT_MEAL_TIMES, MEAL_OFFSET_MIN } from './constants.js';
import { addMinutes, toMinutes } from './time.js';

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

/**
 * Build the daily dose times for a medicine from the user's meal times.
 * @param {{frequency:string, mealRelation?:string, preferredSlot?:string, times?:string[]}} med
 * @param {Partial<typeof DEFAULT_MEAL_TIMES>} [mealTimes]
 * @returns {string[]} sorted unique "HH:mm"
 */
export function buildSchedule(med, mealTimes = {}) {
  const meals = { ...DEFAULT_MEAL_TIMES, ...(mealTimes || {}) };
  const offset = MEAL_OFFSET_MIN[med.mealRelation ?? 'any'] ?? 0;
  let anchors;
  let applyOffset = true;
  switch (med.frequency) {
    case 'once':
      anchors = [med.preferredSlot === 'night' ? meals.dinner : meals.breakfast];
      break;
    case 'twice':
      anchors = [meals.breakfast, meals.dinner];
      break;
    case 'thrice':
      anchors = [meals.breakfast, meals.lunch, meals.dinner];
      break;
    case 'bedtime':
      anchors = [meals.bed];
      applyOffset = false;
      break;
    case 'custom':
      anchors = (med.times || []).filter((t) => HHMM.test(t));
      applyOffset = false;
      break;
    default:
      throw new Error(`buildSchedule: unknown frequency "${med.frequency}"`);
  }
  const times = anchors.map((t) => (applyOffset ? addMinutes(t, offset) : t));
  return [...new Set(times)].sort((a, b) => toMinutes(a) - toMinutes(b));
}
