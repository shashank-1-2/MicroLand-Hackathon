// Create the composite indexes in ../../firestore.indexes.json via the Firestore Admin REST API,
// using the service account. Existing indexes are skipped. Index builds take a few minutes.
// Usage (from server/): node --env-file=.env scripts/deploy-indexes.js
import { readFile } from 'node:fs/promises';
import { adminApp } from '../src/lib/firebase.js';

const app = adminApp();
const project = app.options.projectId ?? process.env.FIREBASE_PROJECT_ID;
const { access_token: token } = await app.options.credential.getAccessToken();
const { indexes } = JSON.parse(await readFile(new URL('../../firestore.indexes.json', import.meta.url), 'utf8'));

for (const { collectionGroup, queryScope, fields } of indexes) {
  const url = `https://firestore.googleapis.com/v1/projects/${project}/databases/(default)/collectionGroups/${collectionGroup}/indexes`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ queryScope, fields: fields.map(({ fieldPath, order }) => ({ fieldPath, order })) }),
  });
  const label = `${collectionGroup} (${fields.map((f) => f.fieldPath).join(', ')})`;
  if (res.ok) console.log('creating', label);
  else if (res.status === 409) console.log('exists  ', label);
  else {
    console.error('failed  ', label, res.status, (await res.text()).slice(0, 300));
    process.exitCode = 1;
  }
}
