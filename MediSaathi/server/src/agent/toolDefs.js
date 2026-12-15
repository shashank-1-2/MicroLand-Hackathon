import { FORMS, FREQUENCIES, MEAL_RELATIONS, SEVERITY } from '@ms/shared';

const fn = (name, description, parameters) => ({ type: 'function', function: { name, description, parameters } });
const str = { type: 'string' };

const medItem = {
  type: 'object',
  properties: {
    brand: str,
    generics: { type: 'array', items: str },
    strength: str,
    form: { type: 'string', enum: FORMS },
    dosePerIntake: { type: 'number' },
    frequency: { type: 'string', enum: FREQUENCIES },
    mealRelation: { type: 'string', enum: MEAL_RELATIONS },
    preferredSlot: { type: 'string', enum: ['morning', 'night'] },
    times: { type: 'array', items: str, description: 'HH:mm, only for frequency "custom" with times the user stated' },
    stockCount: { type: 'integer', description: 'Only if the user said how many tablets they have' },
  },
  required: ['brand', 'generics', 'frequency'],
};

/** Tool definitions sent to the LLM (PLAN §10.3). The agent has no write tools. */
export const TOOL_DEFS = [
  fn('search_drug', 'Identify a medicine by brand or generic name (Indian brands). Call it for EVERY medicine the user names.', {
    type: 'object',
    properties: { name: str },
    required: ['name'],
  }),
  fn('get_current_medications', "List the user's current active medicines.", { type: 'object', properties: {} }),
  fn('get_today_doses', "List today's doses with time and status.", { type: 'object', properties: {} }),
  fn('check_interactions', 'Check interactions between generics. The user\'s current medicines are added automatically.', {
    type: 'object',
    properties: { generics: { type: 'array', items: str } },
    required: ['generics'],
  }),
  fn('build_schedule', "Compute dose times from the user's meal times. Always use these times.", {
    type: 'object',
    properties: { medications: { type: 'array', items: medItem } },
    required: ['medications'],
  }),
  fn('submit_proposal', 'Submit the final answer. Call exactly once, at the end.', {
    type: 'object',
    properties: {
      kind: { type: 'string', enum: ['schedule', 'answer'] },
      summary: { type: 'string', description: 'Plain language, in the user\'s language, max 400 chars' },
      medications: { type: 'array', items: medItem },
      reminders: { type: 'object', properties: { count: { type: 'integer' }, description: str }, required: ['count', 'description'] },
      warnings: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            text: str,
            severity: { type: 'string', enum: SEVERITY },
            pair: { type: 'array', items: str },
            source: str,
          },
          required: ['text', 'severity', 'source'],
        },
      },
      precautions: { type: 'array', items: str },
      reasons: { type: 'array', items: { type: 'object', properties: { item: str, why: str }, required: ['item', 'why'] } },
      answer: { type: 'string', description: 'For kind "answer"' },
    },
    required: ['kind', 'summary', 'reminders'],
  }),
];
