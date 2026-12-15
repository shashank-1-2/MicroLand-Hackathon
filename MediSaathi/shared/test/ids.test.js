import { test } from 'node:test';
import assert from 'node:assert/strict';
import { doseEventId, notificationId, pairKey } from '../src/index.js';

test('doseEventId format', () => {
  assert.equal(doseEventId('m1', '20261205', '0830'), 'm1_20261205_0830');
  assert.throws(() => doseEventId('m1', '2026-12-05', '0830'));
});

test('notificationId is stable, positive and < 2^31', () => {
  assert.equal(notificationId('abc'), notificationId('abc'));
  assert.notEqual(notificationId('abc'), notificationId('abc:f'));
  for (let i = 0; i < 10000; i++) {
    const s = Math.random().toString(36).repeat(1 + (i % 5));
    const id = notificationId(s);
    assert.ok(Number.isInteger(id) && id > 0 && id < 2 ** 31, s);
  }
});

test('pairKey is order-insensitive', () => {
  assert.equal(pairKey('Aspirin', 'clopidogrel'), pairKey('Clopidogrel', 'aspirin'));
});
