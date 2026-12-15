import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.JOBS_SECRET = 'test-secret-0123456789';
const { createApp } = await import('../src/app.js');

const app = createApp({ runJobs: async () => ({ missed: { found: 0, marked: 0, alerts: 0 } }) });

test('jobs: missing or wrong secret → 401', async () => {
  assert.equal((await request(app).post('/jobs/check-missed')).status, 401);
  assert.equal((await request(app).post('/jobs/check-missed').set('x-jobs-secret', 'nope')).status, 401);
});

test('jobs: right secret runs the jobs', async () => {
  const res = await request(app).post('/jobs/check-missed').set('x-jobs-secret', 'test-secret-0123456789');
  assert.equal(res.status, 200);
  assert.equal(res.body.missed.alerts, 0);
});
