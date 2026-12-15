import { FieldValue } from 'firebase-admin/firestore';

/** FCM errors that mean the token is dead and should be removed from the user doc. */
const DEAD = new Set(['messaging/registration-token-not-registered', 'messaging/invalid-registration-token']);

/**
 * Push one notification to every device of the given users (PLAN §9.5).
 * Tokens come from users/{uid}.fcmTokens; dead tokens are pruned. Never logs tokens or text (PHI).
 * @param {{ db: FirebaseFirestore.Firestore, messaging: { sendEachForMulticast: Function } }} deps
 * @param {string[]} uids
 * @param {{ title: string, body: string, data?: Record<string, string> }} msg
 * @returns {Promise<{ tokens: number, sent: number, pruned: number }>}
 */
export async function sendToUsers({ db, messaging }, uids, { title, body, data = {} }) {
  const unique = [...new Set(uids)].filter(Boolean);
  if (!unique.length) return { tokens: 0, sent: 0, pruned: 0 };
  const snaps = await Promise.all(unique.map((uid) => db.collection('users').doc(uid).get()));
  /** @type {{ uid: string, token: string }[]} */
  const targets = [];
  for (const snap of snaps) {
    const tokens = snap.exists ? snap.data().fcmTokens ?? [] : [];
    for (const token of new Set(tokens)) if (typeof token === 'string' && token) targets.push({ uid: snap.id, token });
  }
  if (!targets.length) return { tokens: 0, sent: 0, pruned: 0 };

  const res = await messaging.sendEachForMulticast({
    tokens: targets.map((t) => t.token),
    notification: { title, body },
    data,
    android: { priority: 'high', notification: { channelId: 'alerts', icon: 'ic_stat_pill', color: '#0F766E' } },
  });

  const dead = new Map(); // uid → tokens
  res.responses.forEach((r, i) => {
    if (r.success || !DEAD.has(r.error?.code)) return;
    const { uid, token } = targets[i];
    dead.set(uid, [...(dead.get(uid) ?? []), token]);
  });
  await Promise.all(
    [...dead].map(([uid, tokens]) => db.collection('users').doc(uid).update({ fcmTokens: FieldValue.arrayRemove(...tokens) })),
  );
  return { tokens: targets.length, sent: res.successCount, pruned: [...dead.values()].flat().length };
}
