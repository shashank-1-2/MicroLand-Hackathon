import { test } from 'node:test';
import assert from 'node:assert/strict';
import { medicationSchema, proposalSchema, goalSchema, linkCodeSchema, interactionsRequestSchema } from '../src/index.js';

const med = {
  brandName: 'Telma 40',
  generics: ['telmisartan'],
  strength: '40 mg',
  form: 'tablet',
  dosePerIntake: 1,
  frequency: 'once',
  mealRelation: 'any',
  times: ['08:00'],
  startDate: '2026-12-01',
  stockCount: 30,
};

test('medicationSchema accepts a valid med and fills defaults', () => {
  const r = medicationSchema.parse(med);
  assert.equal(r.active, true);
  assert.equal(r.endDate, null);
});

test('medicationSchema rejects bad fields', () => {
  for (const bad of [
    { brandName: '' },
    { generics: [] },
    { form: 'pill' },
    { dosePerIntake: 0 },
    { frequency: 'weekly' },
    { times: ['8:00'] },
    { startDate: '01/12/2026' },
    { stockCount: -1 },
    { color: 'red' },
  ]) {
    assert.equal(medicationSchema.safeParse({ ...med, ...bad }).success, false, JSON.stringify(bad));
  }
});

test('proposalSchema', () => {
  const p = {
    kind: 'schedule',
    summary: 'Plan',
    medications: [{ brand: 'Telma 40', generics: ['telmisartan'], frequency: 'once', times: ['08:00'] }],
    reminders: { count: 1, description: '1 daily reminder' },
    warnings: [{ text: 'x', severity: 'moderate', source: 'DDInter' }],
  };
  assert.equal(proposalSchema.safeParse(p).success, true);
  assert.equal(proposalSchema.safeParse({ ...p, kind: 'write' }).success, false);
  assert.equal(proposalSchema.safeParse({ ...p, warnings: [{ text: 'x', severity: 'high', source: 's' }] }).success, false);
});

test('goal, link code, interactions', () => {
  assert.equal(goalSchema.safeParse({ goal: 'hi' }).success, false);
  assert.equal(goalSchema.parse({ goal: 'make a schedule' }).locale, 'en');
  assert.equal(linkCodeSchema.safeParse({ code: '12345' }).success, false);
  assert.equal(linkCodeSchema.safeParse({ code: '123456' }).success, true);
  assert.equal(interactionsRequestSchema.safeParse({ generics: ['aspirin'] }).success, false);
  assert.equal(interactionsRequestSchema.safeParse({ generics: ['aspirin', 'telmisartan'] }).success, true);
});

test('profileFieldsSchema coerces age and trims name', async () => {
  const { profileFieldsSchema } = await import('../src/schemas.js');
  const r = profileFieldsSchema.parse({ name: '  Ramesh ', age: '72', role: 'patient' });
  assert.deepEqual(r, { name: 'Ramesh', age: 72, role: 'patient' });
  assert.equal(profileFieldsSchema.safeParse({ name: '', age: 0, role: 'x' }).success, false);
});

test('mealTimesSchema rejects bad times', async () => {
  const { mealTimesSchema } = await import('../src/schemas.js');
  assert.equal(mealTimesSchema.safeParse({ wake: '7:00', breakfast: '08:00', lunch: '13:00', dinner: '20:00', bed: '22:00' }).success, false);
});

test('doctor suffix and disclaimer exist in both languages', async () => {
  const { doctorSuffix, disclaimer } = await import('../src/index.js');
  assert.match(doctorSuffix('en'), /doctor or pharmacist/);
  assert.match(doctorSuffix('hi'), /डॉक्टर या फार्मासिस्ट/);
  assert.notEqual(disclaimer('hi'), disclaimer('en'));
});

test('healthRecordSchema', async () => {
  const { healthRecordSchema, HEALTH_RECORD_TYPES } = await import('../src/index.js');
  const ok = { type: 'allergy', title: '  Penicillin allergy ', date: '2026-11-28' };
  const r = healthRecordSchema.parse(ok);
  assert.equal(r.title, 'Penicillin allergy');
  assert.equal(r.details, '');
  for (const type of HEALTH_RECORD_TYPES) assert.equal(healthRecordSchema.safeParse({ ...ok, type }).success, true);
  for (const bad of [
    { type: 'surgery' },
    { title: '   ' },
    { title: 'x'.repeat(81) },
    { date: '28/11/2026' },
    { details: 'x'.repeat(501) },
  ]) {
    assert.equal(healthRecordSchema.safeParse({ ...ok, ...bad }).success, false, JSON.stringify(bad));
  }
});
