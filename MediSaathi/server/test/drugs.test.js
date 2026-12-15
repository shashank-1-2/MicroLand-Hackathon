import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
const { createApp } = await import('../src/app.js');
const { loadDrugIndex } = await import('../src/services/drugIndex.js');

const drugIndex = await loadDrugIndex();
const auth = (req, _res, next) => ((req.user = { uid: 'u1' }), next());
const app = createApp({ drugIndex, auth });

test('search tolerates typos and spaces', async () => {
  for (const q of ['telma', 'glyco met', 'ecosprn']) {
    const res = await request(app).get('/api/drugs/search').query({ q });
    assert.equal(res.status, 200, q);
    assert.ok(res.body.results.length > 0, `no results for ${q}`);
  }
  const res = await request(app).get('/api/drugs/search').query({ q: 'glyco met' });
  assert.match(res.body.results[0].brand, /Glycomet/);
});

test('plain brand query keeps list order (Telma 40 first)', async () => {
  const res = await request(app).get('/api/drugs/search').query({ q: 'telma' });
  assert.equal(res.body.results[0].brand, 'Telma 40');
});

test('search validates q', async () => {
  const res = await request(app).get('/api/drugs/search').query({ q: 'a' });
  assert.equal(res.status, 400);
});

test('Telma + Ecosprin → moderate interaction with doctor suffix', async () => {
  const res = await request(app).post('/api/interactions/check').send({ generics: ['telmisartan', 'metformin', 'Aspirin'] });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body.interactions[0].pair, ['aspirin', 'telmisartan']);
  assert.equal(res.body.interactions[0].severity, 'moderate');
  assert.match(res.body.disclaimer, /confirm with your doctor or pharmacist/);
});

test('synonyms normalise and unknowns are reported', async () => {
  const res = await request(app).post('/api/interactions/check').send({ generics: ['paracetamol', 'warfarin', 'xyzzy'] });
  assert.equal(res.body.interactions[0].severity, 'moderate');
  assert.deepEqual(res.body.unknown, ['xyzzy']);
});

test('resolve: brand, generic, fuzzy', () => {
  assert.equal(drugIndex.resolve('Telma 40').id, 'telma-40');
  assert.equal(drugIndex.resolve('glycomet500').id, 'glycomet-500');
  assert.equal(drugIndex.resolve('qwertyuiop'), null);
});

test('/api without token → 401 by default', async () => {
  const res = await request(createApp({ drugIndex })).get('/api/drugs/search?q=telma');
  assert.equal(res.status, 401);
});
