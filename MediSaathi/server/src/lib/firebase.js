import { initializeApp, getApps, applicationDefault } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { env } from '../config/env.js';

/**
 * Lazily initialise firebase-admin. Locally, credentials come from
 * GOOGLE_APPLICATION_CREDENTIALS (./service-account.json); on Cloud Run, from ADC.
 * Lazy so tests and /health run without credentials.
 */
function app() {
  if (getApps().length) return getApps()[0];
  return initializeApp({ credential: applicationDefault(), projectId: env.FIREBASE_PROJECT_ID });
}

export const adminAuth = () => getAuth(app());
export const db = () => getFirestore(app());
export const messaging = () => getMessaging(app());
export const adminApp = app;
