// Publish ../../firestore.rules to the Firebase project using the service account.
// Usage (from server/): node --env-file=.env scripts/deploy-rules.js
import { readFile } from 'node:fs/promises';
import { getSecurityRules } from 'firebase-admin/security-rules';
import { adminApp } from '../src/lib/firebase.js';

const source = await readFile(new URL('../../firestore.rules', import.meta.url), 'utf8');
const ruleset = await getSecurityRules(adminApp()).releaseFirestoreRulesetFromSource(source);
console.log('Firestore rules released:', ruleset.name);
