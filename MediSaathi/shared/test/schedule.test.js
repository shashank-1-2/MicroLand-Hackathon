import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule } from '../src/index.js';

const meals = { breakfast: '08:00', lunch: '13:00', dinner: '20:00', bed: '22:00' };
const cases = [
  [{ frequency: 'once', mealRelation: 'after' }, ['08:15']],
  [{ frequency: 'once', mealRelation: 'before' }, ['07:30']],
  [{ frequency: 'once', mealRelation: 'any' }, ['08:00']],
  [{ frequency: 'once', mealRelation: 'after', preferredSlot: 'night' }, ['20:15']],
  [{ frequency: 'twice', mealRelation: 'after' }, ['08:15', '20:15']],
  [{ frequency: 'twice', mealRelation: 'before' }, ['07:30', '19:30']],
  [{ frequency: 'thrice', mealRelation: 'after' }, ['08:15', '13:15', '20:15']],
  [{ frequency: 'thrice', mealRelation: 'before' }, ['07:30', '12:30', '19:30']],
  [{ frequency: 'bedtime', mealRelation: 'after' }, ['22:00']],
  [{ frequency: 'custom', times: ['21:00', '06:30', '21:00'] }, ['06:30', '21:00']],
];

for (const [med, expected] of cases) {
  test(`buildSchedule ${JSON.stringify(med)}`, () => {
    assert.deepEqual(buildSchedule(med, meals), expected);
  });
}

test('uses default meal times and rejects unknown frequency', () => {
  assert.deepEqual(buildSchedule({ frequency: 'once', mealRelation: 'any' }), ['08:00']);
  assert.throws(() => buildSchedule({ frequency: 'weekly' }));
});
