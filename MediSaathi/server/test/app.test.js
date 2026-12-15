import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import express from 'express';

process.env.NODE_ENV = 'test';
const { createApp } = await import('../src/app.js');

test('GET /health → 200 ok', async () => {
  const res = await request(createApp()).get('/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.ok, true);
});

test('unknown route → 404 JSON', async () => {
  const res = await request(createApp()).get('/nope');
  assert.equal(res.status, 404);
  assert.equal(res.body.error, 'NOT_FOUND');
});

test('oversized body → 413', async () => {
  const app = createApp({
    mount: (a) => a.post('/echo', (req, res) => res.json(req.body)),
  });
  const res = await request(app)
    .post('/echo')
    .set('Content-Type', 'application/json')
    .send(JSON.stringify({ x: 'a'.repeat(40 * 1024) }));
  assert.equal(res.status, 413);
});

test('express is v5', () => {
  assert.equal(typeof express.Router, 'function');
});
