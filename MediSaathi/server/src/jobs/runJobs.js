import { env } from '../config/env.js';
import { db, messaging } from '../lib/firebase.js';
import { logger } from '../lib/logger.js';
import { checkMissed } from './checkMissed.js';
import { checkRefills } from './checkRefills.js';
import { notifyCaregiversOfMissed } from './pushes.js';
import { sendToUsers } from '../services/fcm.js';

let running = false;

/** A pass that takes longer than this is abandoned so a hung Firestore call can't block every later pass. */
export const PASS_TIMEOUT_MS = 45_000;

/**
 * Reject if `promise` doesn't settle within `ms`.
 * @template T
 * @param {Promise<T>} promise
 * @param {number} ms
 * @returns {Promise<T>}
 */
export function withTimeout(promise, ms) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`jobs pass timed out after ${ms} ms`)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

/** One pass of the background jobs (in-process loop and POST /jobs/check-missed). Never overlaps. */
export async function runJobs({ timeoutMs = PASS_TIMEOUT_MS } = {}) {
  if (running) return { skipped: true };
  running = true;
  try {
    const fs = db();
    const send = (uids, msg) => sendToUsers({ db: fs, messaging: messaging() }, uids, msg);
    const missed = await withTimeout(
      checkMissed({
        db: fs,
        graceMinutes: env.MISSED_GRACE_MINUTES,
        onNewAlert: notifyCaregiversOfMissed({ db: fs, send }),
        log: logger,
      }),
      timeoutMs,
    );
    // Separate so a refill failure (e.g. index still building) never hides missed-dose work.
    let refills;
    try {
      refills = await withTimeout(checkRefills({ db: fs, send, log: logger }), timeoutMs);
    } catch (err) {
      logger.warn({ err: err?.code ?? err?.message }, 'refill pass failed');
      refills = { error: err?.code ?? 'failed' };
    }
    return { missed, refills };
  } finally {
    running = false;
  }
}

/** Start the 60 s loop (prototype stand-in for Cloud Scheduler). Returns a stop function. */
export function startJobLoop(intervalSec = env.MISSED_CHECK_INTERVAL_SEC) {
  if (!intervalSec) return () => {};
  const tick = () =>
    runJobs()
      .then((r) => (r.missed?.alerts || r.refills?.pushed) && logger.info({ jobs: r }, 'jobs pass'))
      .catch((err) => logger.warn({ err: err?.message }, 'jobs pass failed'));
  const timer = setInterval(tick, intervalSec * 1000);
  timer.unref();
  tick();
  return () => clearInterval(timer);
}
