import { AppError } from '../lib/errors.js';
import { adminAuth, db } from '../lib/firebase.js';

const PROFILE_TTL_MS = 60_000;
/** @type {Map<string, { at: number, profile: object|null }>} */
const profileCache = new Map();

async function loadProfile(uid) {
  const hit = profileCache.get(uid);
  if (hit && Date.now() - hit.at < PROFILE_TTL_MS) return hit.profile;
  const snap = await db().collection('users').doc(uid).get();
  const profile = snap.exists ? snap.data() : null;
  profileCache.set(uid, { at: Date.now(), profile });
  return profile;
}

/** Drop a cached profile (call after server-side writes to users/{uid}). */
export function invalidateProfile(uid) {
  profileCache.delete(uid);
}

/**
 * Verify the Firebase ID token and attach `req.user` and `req.profile`.
 * @param {{ verify?: (token: string) => Promise<{uid: string, email?: string}>, profile?: (uid: string) => Promise<object|null> }} [deps]
 */
export function requireAuth(deps = {}) {
  const verify = deps.verify ?? ((t) => adminAuth().verifyIdToken(t));
  const getProfile = deps.profile ?? loadProfile;
  return async (req, _res, next) => {
    const header = req.get('authorization') ?? '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next(new AppError('UNAUTHENTICATED', 401, 'Please log in again'));
    let decoded;
    try {
      decoded = await verify(token);
    } catch {
      return next(new AppError('UNAUTHENTICATED', 401, 'Please log in again'));
    }
    req.user = { uid: decoded.uid, email: decoded.email };
    try {
      req.profile = await getProfile(decoded.uid);
    } catch (err) {
      return next(err);
    }
    next();
  };
}

/** @param {'patient'|'caregiver'} role */
export function requireRole(role) {
  return (req, _res, next) => {
    if (req.profile?.role !== role) return next(new AppError('FORBIDDEN', 403, 'Not allowed for this account'));
    next();
  };
}
