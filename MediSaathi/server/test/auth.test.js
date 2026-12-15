import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
const { createApp } = await import('../src/app.js');
const { requireAuth, requireRole } = await import('../src/middleware/auth.js');

const fakeAuth = requireAuth({
  verify: async (t) => {
    if (t !== 'good') throw new Error('bad token');
    return { uid: 'u1', email: 'a@b.c' };
  },
  profile: async () => ({ role: 'patient' }),
});

const app = createApp({
  mount: (a) => {
    a.get('/t/me', fakeAuth, (req, res) => res.json({ uid: req.user.uid, role: req.profile.role }));
    a.get('/t/cg', fakeAuth, requireRole('caregiver'), (_req, res) => res.json({ ok: true }));
  },
});

test('no token → 401', async () => {
  const res = await request(app).get('/t/me');
  assert.equal(res.status, 401);
  assert.equal(res.body.error, 'UNAUTHENTICATED');
});

test('bad token → 401', async () => {
  const res = await request(app).get('/t/me').set('Authorization', 'Bearer nope');
  assert.equal(res.status, 401);
});

test('good token → user + profile attached', async () => {
  const res = await request(app).get('/t/me').set('Authorization', 'Bearer good');
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { uid: 'u1', role: 'patient' });
});

test('wrong role → 403', async () => {
  const res = await request(app).get('/t/cg').set('Authorization', 'Bearer good');
  assert.equal(res.status, 403);
});
