import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Timestamp } from 'firebase-admin/firestore';

process.env.NODE_ENV = 'test';
const { checkMissed } = await import('../src/jobs/checkMissed.js');
const { checkRefills } = await import('../src/jobs/checkRefills.js');
const { notifyCaregiversOfMissed, missedPushText } = await import('../src/jobs/pushes.js');
const { sendToUsers } = await import('../src/services/fcm.js');

const NOW = Date.parse('2026-11-28T10:00:00Z'); // 15:30 IST
const at = (minsAgo) => Timestamp.fromMillis(NOW - minsAgo * 60_000);

/**
 * In-memory Firestore covering what the jobs touch: users/{uid} get/update,
 * users/{uid}/alerts/{id} create, and one collection-group query result.
 */
function fakeDb({ users = {}, groupDocs = [], meds = {} }) {
  const alerts = new Map();
  const query = { where: () => query, orderBy: () => query, limit: () => query, get: async () => {
    const docs = groupDocs.filter((d) => query.filter(d.data()));
    return { docs, size: docs.length };
  } };
  query.filter = () => true;
  const userDoc = (uid) => ({
    get: async () => ({ id: uid, exists: !!users[uid], data: () => users[uid] }),
    update: async (patch) => {
      for (const [k, v] of Object.entries(patch)) {
        // FieldValue.arrayRemove sentinel: apply by reading its elements.
        const removed = v?.elements ?? [];
        users[uid][k] = (users[uid][k] ?? []).filter((x) => !removed.includes(x));
      }
    },
    collection: () => ({
      doc: (id) => ({
        get: async () => ({ exists: !!meds[`${uid}/${id}`], data: () => meds[`${uid}/${id}`] }),
        create: async (data) => {
          const key = `${uid}/${id}`;
          if (alerts.has(key)) throw Object.assign(new Error('exists'), { code: 6 });
          alerts.set(key, data);
        },
      }),
    }),
  });
  return { alerts, query, collectionGroup: () => query, collection: () => ({ doc: userDoc }) };
}

const groupDoc = (uid, id, data) => ({
  id,
  data: () => data,
  updateTime: 't0',
  ref: { parent: { parent: { id: uid } }, update: async (patch) => Object.assign(data, patch) },
});

const RAMESH = { name: 'Ramesh', timezone: 'Asia/Kolkata', caregiverIds: ['priya'] };

test('missed dose pushes to caregivers once; a second run sends nothing', async () => {
  const dose = { medId: 'm1', brandName: 'Telma 40', status: 'pending', scheduledAt: at(90) }; // 14:00 IST
  const db = fakeDb({ users: { ramesh: RAMESH }, groupDocs: [groupDoc('ramesh', 'm1_20261128_1400', dose)] });
  db.query.filter = (d) => d.status === 'pending';
  const sent = [];
  const send = async (uids, msg) => sent.push({ uids, msg });
  const onNewAlert = notifyCaregiversOfMissed({ db, send });

  await checkMissed({ db, graceMinutes: 30, now: NOW, onNewAlert });
  assert.equal(sent.length, 1);
  assert.deepEqual(sent[0].uids, ['priya']);
  assert.equal(sent[0].msg.body, 'Missed dose: Telma 40 at 2:00 PM · Ramesh');
  assert.deepEqual(sent[0].msg.data, { type: 'missed', patientUid: 'ramesh', doseEventId: 'm1_20261128_1400' });

  dose.status = 'pending'; // alert already exists → createOnce false → no push
  await checkMissed({ db, graceMinutes: 30, now: NOW, onNewAlert });
  assert.equal(sent.length, 1, 'no second push');
});

test('missed dose with no linked caregiver sends nothing', async () => {
  const db = fakeDb({ users: { solo: { name: 'Solo' } } });
  const sent = [];
  await notifyCaregiversOfMissed({ db, send: async (...a) => sent.push(a) })('solo', { brandName: 'X', scheduledAt: new Date(NOW), doseEventId: 'd' });
  assert.equal(sent.length, 0);
});

test('missedPushText uses the patient timezone', () => {
  assert.equal(missedPushText({ name: 'R' }, { brandName: 'B', scheduledAt: new Date('2026-11-28T14:30:00Z') }).body, 'Missed dose: B at 8:00 PM · R');
});

test('sendToUsers sends to every token and prunes dead ones', async () => {
  const users = { priya: { fcmTokens: ['good', 'dead'] }, anil: { fcmTokens: ['good2'] } };
  const db = fakeDb({ users });
  let request;
  const messaging = {
    sendEachForMulticast: async (req) => {
      request = req;
      return {
        successCount: 2,
        responses: req.tokens.map((tk) => (tk === 'dead' ? { success: false, error: { code: 'messaging/registration-token-not-registered' } } : { success: true })),
      };
    },
  };
  const r = await sendToUsers({ db, messaging }, ['priya', 'anil', 'priya'], { title: 't', body: 'b', data: { a: '1' } });
  assert.deepEqual(r, { tokens: 3, sent: 2, pruned: 1 });
  assert.equal(request.android.priority, 'high');
  assert.equal(request.android.notification.channelId, 'alerts');
  assert.deepEqual(users.priya.fcmTokens, ['good']);
  assert.deepEqual(users.anil.fcmTokens, ['good2']);
});

test('sendToUsers with no tokens does not call FCM', async () => {
  const db = fakeDb({ users: { priya: {} } });
  const messaging = { sendEachForMulticast: async () => assert.fail('should not send') };
  assert.deepEqual(await sendToUsers({ db, messaging }, ['priya'], { title: 't', body: 'b' }), { tokens: 0, sent: 0, pruned: 0 });
});

test('checkRefills pushes each unpushed refill alert once and marks it pushed', async () => {
  const alert = { type: 'refill', medId: 'm1', pushed: false, createdAt: at(10), message: 'Telma 40 is running low' };
  // No brandName on the alert (installed APKs don't write it): the job reads it from the medicine.
  const db = fakeDb({
    users: { ramesh: RAMESH },
    groupDocs: [groupDoc('ramesh', 'refill_m1_20261128', alert)],
    meds: { 'ramesh/m1': { brandName: 'Telma 40' } },
  });
  db.query.filter = (d) => d.type === 'refill' && d.pushed === false;
  const sent = [];
  const send = async (uids, msg) => sent.push({ uids, msg });

  assert.deepEqual(await checkRefills({ db, send, now: NOW }), { found: 1, pushed: 1 });
  assert.equal(alert.pushed, true);
  assert.deepEqual(sent[0].uids, ['priya']);
  assert.equal(sent[0].msg.body, 'Running low: Telma 40 · Ramesh');
  assert.equal(sent[0].msg.data.patientUid, 'ramesh');
  assert.deepEqual(await checkRefills({ db, send, now: NOW }), { found: 0, pushed: 0 });
  assert.equal(sent.length, 1);
});
