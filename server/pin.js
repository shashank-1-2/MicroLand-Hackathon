import crypto from 'node:crypto';
import { q } from './db.js';
import { HttpError } from './validate.js';

export function hashPin(pin) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(pin, salt, 32).toString('hex')}`;
}

export function checkPin(pin, stored) {
  const [salt, hash] = stored.split(':');
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), crypto.scryptSync(String(pin), salt, 32));
}

let failures = 0;
let lockedUntil = 0;

export async function verify(pin) {
  const [user] = await q('SELECT caregiver_pin_hash AS hash FROM users WHERE id = 1');
  if (!user.hash) return; // no PIN set yet
  if (!pin) throw new HttpError(401, 'Caregiver PIN required');
  if (Date.now() < lockedUntil) throw new HttpError(429, 'Too many tries. Wait one minute.');
  if (!checkPin(pin, user.hash)) {
    if (++failures >= 5) { lockedUntil = Date.now() + 60000; failures = 0; }
    throw new HttpError(401, 'Wrong PIN');
  }
  failures = 0;
}

export const requirePin = async (req, res, next) => {
  await verify(req.get('x-pin'));
  next();
};
