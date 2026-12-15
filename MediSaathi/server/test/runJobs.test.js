import { test } from 'node:test';
import assert from 'node:assert/strict';
import { withTimeout } from '../src/jobs/runJobs.js';

test('withTimeout rejects a promise that never settles', async () => {
  await assert.rejects(withTimeout(new Promise(() => {}), 20), /timed out/);
});

test('withTimeout passes through a value that arrives in time', async () => {
  assert.equal(await withTimeout(Promise.resolve(7), 1000), 7);
});
