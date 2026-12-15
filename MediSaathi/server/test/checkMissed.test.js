import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Timestamp } from 'firebase-admin/firestore';

process.env.NODE_ENV = 'test';
const { checkMissed } = await import('../src/jobs/checkMissed.js');

/** Minimal in-memory Firestore: doseEvents for the job query + alerts with create() semantics. */
function fakeDb(doses) {
  const alerts = new Map();
  const docs = doses.map((d) => ({
    id: d.id,
    data: () => d,
    updateTime: 't0',
    ref: {
      parent: { parent: { id: d.uid } },
      update: async (patch) => Object.assign(d, patch),
    },
  }));
  const query = {
    where: () => query,
    limit: () => query,
    get: async () => {
      const hits = docs.filter((x) => x.data().status === 'pending' && x.data().scheduledAt.toMillis() < query.cutoff);
      return { docs: hits, size: hits.length };
    },
  };
  return {
    alerts,
    query,
    collectionGroup: () => query,
    collection: () => ({
      doc: (uid) => ({
        collection: () => ({
          doc: (id) => ({
            create: async (data) => {
              const key = `${uid}/${id}`;
              if (alerts.has(key)) throw Object.assign(new Error('exists'), { code: 6 });
              alerts.set(key, data);
            },
          }),
        }),
      }),
    }),
  };
}

const NOW = Date.parse('2026-11-28T10:00:00Z');
const at = (minsAgo) => Timestamp.fromMillis(NOW - minsAgo * 60_000);

test('checkMissed marks past-grace doses, alerts and notifies once; second run is a no-op', async () => {
  const doses = [
    { id: 'm1_20261128_0800', uid: 'p1', medId: 'm1', brandName: 'Telma 40', status: 'pending', scheduledAt: at(120) },
    { id: 'm1_20261128_0945', uid: 'p1', medId: 'm1', brandName: 'Telma 40', status: 'pending', scheduledAt: at(15) },
    { id: 'm2_20261128_0800', uid: 'p1', medId: 'm2', brandName: 'Ecosprin', status: 'taken', scheduledAt: at(120) },
  ];
  const db = fakeDb(doses);
  db.query.cutoff = NOW - 30 * 60_000;
  const notified = [];
  const onNewAlert = async (uid, a) => notified.push([uid, a.doseEventId]);

  const r1 = await checkMissed({ db, graceMinutes: 30, now: NOW, onNewAlert });
  assert.deepEqual(r1, { found: 1, marked: 1, alerts: 1 });
  assert.equal(doses[0].status, 'missed');
  assert.equal(doses[1].status, 'pending');
  assert.ok(db.alerts.has('p1/missed_m1_20261128_0800'));
  assert.deepEqual(notified, [['p1', 'm1_20261128_0800']]);

  // Simulate a pending dose whose alert already exists (e.g. the job crashed after creating it).
  doses[0].status = 'pending';
  const r2 = await checkMissed({ db, graceMinutes: 30, now: NOW, onNewAlert });
  assert.equal(r2.alerts, 0);
  assert.equal(notified.length, 1, 'no second notification');
});
