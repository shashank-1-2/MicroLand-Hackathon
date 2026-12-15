import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateDoseEvents, localDayRange } from '../src/index.js';

const med = { id: 'med1', times: ['08:15', '20:15'], startDate: '2026-12-01', endDate: null };
// 2026-12-01 00:00 IST = 2026-11-30T18:30Z
const midnightIST = new Date('2026-11-30T18:30:00Z');

test('7 days × 2 times = 14 events', () => {
  const ev = generateDoseEvents(med, { from: midnightIST, now: midnightIST, days: 7 });
  assert.equal(ev.length, 14);
  assert.equal(ev[0].id, 'med1_20261201_0815');
  assert.equal(ev[0].status, 'pending');
});

test('IST → UTC instant is correct', () => {
  const [first] = generateDoseEvents(med, { from: midnightIST, now: midnightIST, days: 1 });
  assert.equal(first.scheduledAt.toISOString(), '2026-12-01T02:45:00.000Z');
});

test('skips past times', () => {
  const now = new Date('2026-12-01T05:00:00Z'); // 10:30 IST
  const ev = generateDoseEvents(med, { from: now, now, days: 1 });
  assert.deepEqual(ev.map((e) => e.id), ['med1_20261201_2015']);
});

test('respects startDate and endDate', () => {
  const m = { ...med, startDate: '2026-12-02', endDate: '2026-12-03' };
  const ev = generateDoseEvents(m, { from: midnightIST, now: midnightIST, days: 7 });
  assert.equal(ev.length, 4);
  assert.ok(ev.every((e) => e.localDate >= '2026-12-02' && e.localDate <= '2026-12-03'));
});

test('deterministic IDs on re-run', () => {
  const a = generateDoseEvents(med, { from: midnightIST, now: midnightIST }).map((e) => e.id);
  const b = generateDoseEvents(med, { from: midnightIST, now: midnightIST }).map((e) => e.id);
  assert.deepEqual(a, b);
});

test('localDayRange gives IST midnight bounds', () => {
  const [s, e] = localDayRange('2026-12-01');
  assert.equal(s.toISOString(), '2026-11-30T18:30:00.000Z');
  assert.equal(e.toISOString(), '2026-12-01T18:30:00.000Z');
});
