// Demo seed (PLAN §0 demo script, M8).
//
//   npm run seed:demo -w server                  # create Ramesh + Priya if missing (refuses if Ramesh already has medicines)
//   npm run seed:demo -w server -- --reset       # wipe Ramesh's medicines, doses, alerts, records, proposals and re-seed
//   npm run seed:demo -w server -- --ahead 5     # the "reminder" dose N minutes from now (default 2)
//   npm run seed:demo -w server -- --trigger-missed   # demo step 4: a past-grace dose → the job marks it missed and pushes to Priya
//
// Passwords live in the gitignored scripts/demo-accounts.local.json (created on first run). FCM tokens on the
// user docs are kept across --reset, so installed phones keep receiving pushes. Prints no passwords or PHI.
import { randomBytes } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FieldValue, Timestamp } from 'firebase-admin/firestore';
import { formatInTimeZone } from 'date-fns-tz';
import {
  DEFAULT_MEAL_TIMES,
  TZ_DEFAULT,
  addDaysToDateStr,
  buildSchedule,
  doseEventId,
  generateDoseEvents,
  healthRecordSchema,
  localDateStr,
  medicationSchema,
} from '@ms/shared';
import { adminAuth, db } from '../src/lib/firebase.js';
import { env } from '../src/config/env.js';

const here = dirname(fileURLToPath(import.meta.url));
const ACCOUNTS_FILE = join(here, 'demo-accounts.local.json');
const TZ = TZ_DEFAULT;
const MIN = 60_000;

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const aheadIdx = argv.indexOf('--ahead');
const AHEAD_MIN = aheadIdx >= 0 ? Number(argv[aheadIdx + 1]) : 2;

const fs = db();
const now = new Date();
const today = localDateStr(now, TZ);

/** Demo accounts; passwords generated once and kept in the gitignored file. */
function loadAccounts() {
  if (existsSync(ACCOUNTS_FILE)) return JSON.parse(readFileSync(ACCOUNTS_FILE, 'utf8'));
  const pw = () => `Ms-${randomBytes(6).toString('hex')}`;
  const accounts = {
    note: 'Demo accounts created by scripts/seed-demo.js (project medi-saathi). Local only, never commit.',
    ramesh: { email: 'ramesh@medisaathi.test', password: pw(), name: 'Ramesh Kumar', age: 72 },
    priya: { email: 'priya@medisaathi.test', password: pw(), name: 'Priya Sharma', age: 45 },
  };
  writeFileSync(ACCOUNTS_FILE, `${JSON.stringify(accounts, null, 2)}\n`, { mode: 0o600 });
  return accounts;
}

/** Create the auth user or bring its password in line with the accounts file. */
async function ensureAuthUser({ email, password, name }) {
  try {
    const u = await adminAuth().getUserByEmail(email);
    await adminAuth().updateUser(u.uid, { password, displayName: name });
    return u.uid;
  } catch (err) {
    if (err?.code !== 'auth/user-not-found') throw err;
    return (await adminAuth().createUser({ email, password, displayName: name })).uid;
  }
}

async function wipePatient(uid) {
  const user = fs.collection('users').doc(uid);
  for (const sub of ['medications', 'doseEvents', 'alerts', 'healthRecords']) await fs.recursiveDelete(user.collection(sub));
  const props = await fs.collection('agentProposals').where('uid', '==', uid).get();
  await Promise.all(props.docs.map((d) => d.ref.delete()));
}

/** The 3 demo medicines, schedule built from default meal times like the app does. */
function demoMeds(startDate) {
  const base = { startDate, endDate: null, notes: '', active: true, dosePerIntake: 1, form: 'tablet' };
  const meds = [
    // One tablet above the refill threshold: Taken on the 2-min reminder → refill alert → live push.
    { brandName: 'Telma 40', generics: ['telmisartan'], strength: '40 mg', frequency: 'once', mealRelation: 'any', stockCount: 6, refillThreshold: 5, color: 'blue' },
    // Already low: low-stock chip + refill alert on the dashboard.
    { brandName: 'Glycomet 500', generics: ['metformin'], strength: '500 mg', frequency: 'twice', mealRelation: 'after', stockCount: 4, refillThreshold: 5, color: 'green' },
    { brandName: 'Ecosprin 75', generics: ['aspirin'], strength: '75 mg', frequency: 'custom', times: ['13:15'], mealRelation: 'after', stockCount: 28, refillThreshold: 5, color: 'orange' },
  ];
  return meds.map((m) => medicationSchema.parse({ ...base, ...m, times: buildSchedule(m, DEFAULT_MEAL_TIMES) }));
}

const doseDoc = (medId, brandName, scheduledAt, extra = {}) => ({
  medId,
  brandName,
  scheduledAt: Timestamp.fromDate(scheduledAt),
  status: 'pending',
  takenAt: null,
  missedAt: null,
  skipReason: null,
  source: null,
  ...extra,
});

async function seed() {
  const accounts = loadAccounts();
  const rameshUid = await ensureAuthUser(accounts.ramesh);
  const priyaUid = await ensureAuthUser(accounts.priya);
  const users = fs.collection('users');
  const ramesh = users.doc(rameshUid);

  const existing = await ramesh.collection('medications').limit(1).get();
  if (!existing.empty && !flag('--reset')) {
    console.log('Ramesh already has medicines. Run with --reset to start over.');
    return;
  }
  if (flag('--reset')) await wipePatient(rameshUid);

  // Profiles (merge keeps fcmTokens of installed phones).
  const profile = { language: 'en', timezone: TZ, theme: 'system', largeText: false, consentAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() };
  await ramesh.set({ ...profile, name: accounts.ramesh.name, age: accounts.ramesh.age, role: 'patient', mealTimes: DEFAULT_MEAL_TIMES, caregiverIds: [priyaUid], patientIds: [], createdAt: FieldValue.serverTimestamp() }, { merge: true });
  await users.doc(priyaUid).set({ ...profile, name: accounts.priya.name, age: accounts.priya.age, role: 'caregiver', caregiverIds: [], patientIds: [rameshUid], createdAt: FieldValue.serverTimestamp() }, { merge: true });

  const startDate = addDaysToDateStr(today, -6);
  const batch = fs.batch();
  const graceCut = now.getTime() - env.MISSED_GRACE_MINUTES * MIN;
  const meds = demoMeds(startDate).map((m) => ({ ...m, id: ramesh.collection('medications').doc().id }));
  /** @type {{ id: string, medId: string, brandName: string, scheduledAt: Date }[]} */
  const past = [];
  let future = 0;

  for (const med of meds) {
    const { id, ...data } = med;
    batch.set(ramesh.collection('medications').doc(id), { ...data, createdBy: 'user', proposalId: null, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
    const start = new Date(`${startDate}T00:00:00+05:30`);
    for (const e of generateDoseEvents(med, { now: new Date(start.getTime() - 1), from: start, days: 13, tz: TZ })) {
      if (e.scheduledAt <= now) past.push({ id: e.id, medId: id, brandName: med.brandName, scheduledAt: e.scheduledAt });
      else {
        batch.set(ramesh.collection('doseEvents').doc(e.id), doseDoc(id, med.brandName, e.scheduledAt));
        future++;
      }
    }
  }

  // Past doses: mostly taken; a couple of earlier misses/skips so the 7-day bars aren't flat; exactly one
  // missed dose with a red alert (the latest one past the grace period); nothing left pending in the past.
  past.sort((a, b) => a.scheduledAt - b.scheduledAt);
  const missedNow = [...past].reverse().find((d) => d.scheduledAt.getTime() < graceCut);
  const glycometEvening = past.filter((d) => d.brandName === 'Glycomet 500' && d.id.endsWith('_2015'));
  const historyMiss = glycometEvening.at(-3)?.id;
  const historySkip = past.find((d) => d.brandName === 'Ecosprin 75')?.id;
  for (const d of past) {
    const ref = ramesh.collection('doseEvents').doc(d.id);
    if (d.id === missedNow?.id || d.id === historyMiss) {
      batch.set(ref, doseDoc(d.medId, d.brandName, d.scheduledAt, { status: 'missed', missedAt: Timestamp.fromMillis(d.scheduledAt.getTime() + env.MISSED_GRACE_MINUTES * MIN) }));
    } else if (d.id === historySkip) {
      batch.set(ref, doseDoc(d.medId, d.brandName, d.scheduledAt, { status: 'skipped', skipReason: 'unwell', source: 'tap' }));
    } else {
      batch.set(ref, doseDoc(d.medId, d.brandName, d.scheduledAt, { status: 'taken', takenAt: Timestamp.fromMillis(d.scheduledAt.getTime() + 6 * MIN), source: 'tap' }));
    }
  }
  if (missedNow) {
    batch.set(ramesh.collection('alerts').doc(`missed_${missedNow.id}`), {
      type: 'missed',
      medId: missedNow.medId,
      doseEventId: missedNow.id,
      brandName: missedNow.brandName,
      scheduledAt: Timestamp.fromDate(missedNow.scheduledAt),
      message: `Missed dose: ${missedNow.brandName}`,
      createdAt: FieldValue.serverTimestamp(),
      acknowledged: false,
      pushed: true, // seeded, not pushed: the live push comes from --trigger-missed
    });
  }

  // The reminder dose N minutes ahead (Telma: Taken → stock 5 = threshold → refill alert + push).
  const telma = meds.find((m) => m.brandName === 'Telma 40');
  const at = new Date(Math.ceil((now.getTime() + AHEAD_MIN * MIN) / MIN) * MIN);
  const aheadId = doseEventId(telma.id, formatInTimeZone(at, TZ, 'yyyyMMdd'), formatInTimeZone(at, TZ, 'HHmm'));
  batch.set(ramesh.collection('doseEvents').doc(aheadId), doseDoc(telma.id, telma.brandName, at));

  // Low stock (Glycomet 4 ≤ 5): refill alert already relayed, so seeding sends no push.
  const glycomet = meds.find((m) => m.brandName === 'Glycomet 500');
  batch.set(ramesh.collection('alerts').doc(`refill_${glycomet.id}_${today.replaceAll('-', '')}`), {
    type: 'refill',
    medId: glycomet.id,
    message: 'Glycomet 500 is running low (4 left). Time to refill.',
    createdAt: FieldValue.serverTimestamp(),
    acknowledged: false,
    pushed: true,
  });

  // Health record (M7H).
  const records = [
    { type: 'condition', title: 'High blood pressure', date: '2018-03-10', details: 'On Telma 40 since 2018.' },
    { type: 'condition', title: 'Type 2 diabetes', date: '2020-07-22', details: 'Diet + Glycomet 500 twice a day.' },
    { type: 'allergy', title: 'Penicillin', date: '2015-01-05', details: 'Skin rash.' },
    { type: 'visit', title: 'Dr. Mehta, BP check', date: addDaysToDateStr(today, -14), details: 'BP 138/86. Continue current medicines. Review in 3 months.' },
  ];
  for (const r of records) {
    batch.set(ramesh.collection('healthRecords').doc(), { ...healthRecordSchema.parse(r), createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() });
  }

  await batch.commit();
  console.log(`Seeded Ramesh (${accounts.ramesh.email}) linked to Priya (${accounts.priya.email}).`);
  console.log(`  ${meds.length} medicines, ${past.length} past doses (1 missed today: ${missedNow ? formatInTimeZone(missedNow.scheduledAt, TZ, 'h:mm a') : 'none'}), ${future} upcoming, reminder at ${formatInTimeZone(at, TZ, 'h:mm a')}, ${records.length} health records.`);
  console.log(`  Passwords: ${ACCOUNTS_FILE}`);
  console.log('  Open the app as Ramesh once while online so the reminder gets scheduled on the phone.');
}

/** Demo step 4: a dose just past the grace period. The 60 s job marks it missed and pushes to Priya. */
async function triggerMissed() {
  const accounts = loadAccounts();
  const uid = (await adminAuth().getUserByEmail(accounts.ramesh.email)).uid;
  const meds = await fs.collection('users').doc(uid).collection('medications').where('active', '==', true).get();
  const med = meds.docs.find((d) => d.data().brandName === 'Ecosprin 75') ?? meds.docs[0];
  if (!med) throw new Error('Seed first: Ramesh has no medicines.');
  const at = new Date(Math.floor((now.getTime() - (env.MISSED_GRACE_MINUTES + 1) * MIN) / MIN) * MIN);
  const id = doseEventId(med.id, formatInTimeZone(at, TZ, 'yyyyMMdd'), formatInTimeZone(at, TZ, 'HHmm'));
  await fs.collection('users').doc(uid).collection('doseEvents').doc(id).set(doseDoc(med.id, med.data().brandName, at));
  console.log(`Pending dose at ${formatInTimeZone(at, TZ, 'h:mm a')} added; the server job marks it missed and pushes to Priya within ~60 s.`);
}

try {
  await (flag('--trigger-missed') ? triggerMissed() : seed());
  process.exit(0);
} catch (err) {
  console.error('seed-demo failed:', err?.code ?? err?.message);
  process.exit(1);
}
