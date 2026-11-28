import express from 'express';
import cors from 'cors';
import { pool, q, tx } from './db.js';
import { HttpError, cleanMedicine, isDate } from './validate.js';
import { syncDoses, upcoming } from './schedule.js';
import { hashPin, verify, requirePin } from './pin.js';
import { makePlan } from './ai.js';

const TZ = process.env.APP_TZ || 'Asia/Kolkata';
const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
const app = express();
app.use(cors({ origin: process.env.WEB_ORIGIN || 'http://localhost:5173' }));
app.use(express.json({ limit: '100kb' }));

const id = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1 || n > 2147483647) throw new HttpError(400, 'Invalid id');
  return n;
};

const COLS = ['name', 'dosage', 'condition', 'instructions', 'times', 'repeat_type', 'repeat_every',
  'week_days', 'start_date', 'end_date', 'units_per_dose', 'stock_count', 'refill_threshold'];

const insertMedicine = (db, m) => db.query(
  `INSERT INTO medicines (user_id, ${COLS.join()}) VALUES (1, ${COLS.map((_, i) => `$${i + 1}`).join()}) RETURNING *`,
  COLS.map((c) => m[c]));

// Profile and PIN
app.get('/api/profile', async (req, res) => {
  const [u] = await q('SELECT name, theme_pref, caregiver_pin_hash IS NOT NULL AS has_pin FROM users WHERE id = 1');
  res.json(u);
});
app.put('/api/profile/theme', async (req, res) => {
  const theme = req.body?.theme === 'dark' ? 'dark' : 'light';
  await q('UPDATE users SET theme_pref = $1 WHERE id = 1', [theme]);
  res.json({ theme });
});
app.put('/api/caregiver/pin', requirePin, async (req, res) => {
  const pin = String(req.body?.pin || '');
  if (!/^\d{4,8}$/.test(pin)) throw new HttpError(400, 'PIN must be 4 to 8 digits');
  await q('UPDATE users SET caregiver_pin_hash = $1 WHERE id = 1', [hashPin(pin)]);
  res.json({ ok: true });
});
app.post('/api/caregiver/verify', async (req, res) => {
  await verify(req.body?.pin);
  res.json({ ok: true });
});

// Medicines
app.get('/api/medicines', async (req, res) => {
  res.json(await q('SELECT * FROM medicines WHERE active ORDER BY name'));
});
app.post('/api/medicines', requirePin, async (req, res) => {
  const { rows } = await insertMedicine(pool, cleanMedicine(req.body, today()));
  res.status(201).json(rows[0]);
});
app.put('/api/medicines/:id', requirePin, async (req, res) => {
  const medId = id(req.params.id);
  const m = cleanMedicine(req.body, today());
  await syncDoses(pool, TZ); // record history under the old schedule first
  const row = await tx(async (db) => {
    const { rows } = await db.query(
      `UPDATE medicines SET ${COLS.map((c, i) => `${c} = $${i + 2}`).join()}, schedule_from = now()
       WHERE id = $1 AND active RETURNING *`, [medId, ...COLS.map((c) => m[c])]);
    if (!rows[0]) throw new HttpError(404, 'Medicine not found');
    await db.query(`DELETE FROM dose_logs WHERE medicine_id = $1 AND status = 'pending' AND scheduled_time > now()`, [medId]);
    return rows[0];
  });
  res.json(row);
});
app.delete('/api/medicines/:id', requirePin, async (req, res) => {
  const medId = id(req.params.id);
  await syncDoses(pool, TZ);
  await tx(async (db) => {
    await db.query('UPDATE medicines SET active = false WHERE id = $1', [medId]); // history is kept
    await db.query(`DELETE FROM dose_logs WHERE medicine_id = $1 AND status = 'pending'`, [medId]);
  });
  res.status(204).end();
});
app.get('/api/refills', async (req, res) => {
  res.json(await q('SELECT * FROM medicines WHERE active AND stock_count <= refill_threshold ORDER BY stock_count'));
});

// Doses
const DOSES = `
  SELECT l.id, l.medicine_id, l.status, m.name, m.dosage, m.instructions,
         to_char(l.scheduled_time AT TIME ZONE $1, 'YYYY-MM-DD') AS date,
         to_char(l.scheduled_time AT TIME ZONE $1, 'HH24:MI') AS time,
         to_char(l.snoozed_until AT TIME ZONE $1, 'HH24:MI') AS snoozed_to
  FROM dose_logs l JOIN medicines m ON m.id = l.medicine_id`;
const DAY = '(l.scheduled_time AT TIME ZONE $1)::date';

app.get('/api/doses/today', async (req, res) => {
  await syncDoses(pool, TZ);
  res.json(await q(`${DOSES} WHERE ${DAY} = $2 ORDER BY l.scheduled_time, m.name`, [TZ, today()]));
});
app.get('/api/doses/upcoming', async (req, res) => {
  await syncDoses(pool, TZ);
  res.json(await upcoming(pool, TZ));
});
app.get('/api/doses/history', async (req, res) => {
  await syncDoses(pool, TZ);
  const { from, to, status, medicineId } = req.query;
  if (!isDate(from) || !isDate(to)) throw new HttpError(400, 'from and to dates are required');
  res.json(await q(
    `${DOSES} WHERE ${DAY} BETWEEN $2 AND $3
       AND ($4::text IS NULL OR l.status = $4) AND ($5::int IS NULL OR l.medicine_id = $5)
     ORDER BY l.scheduled_time DESC`,
    [TZ, from, to, status || null, medicineId ? id(medicineId) : null]));
});
app.get('/api/doses/calendar', async (req, res) => {
  await syncDoses(pool, TZ);
  const first = `${req.query.month}-01`;
  if (!isDate(first)) throw new HttpError(400, 'month must be YYYY-MM');
  res.json(await q(
    `SELECT to_char(${DAY}, 'YYYY-MM-DD') AS date, count(*)::int AS total,
            count(*) FILTER (WHERE status = 'taken')::int AS taken,
            count(*) FILTER (WHERE status IN ('missed','skipped'))::int AS missed
     FROM dose_logs l
     WHERE ${DAY} >= $2::date AND ${DAY} < $2::date + interval '1 month'
     GROUP BY 1`, [TZ, first]));
});
app.post('/api/doses/:id/mark', async (req, res) => {
  const doseId = id(req.params.id);
  const { action } = req.body || {};
  if (!['taken', 'skipped', 'snooze'].includes(action)) throw new HttpError(400, 'Unknown action');
  const result = await tx(async (db) => {
    const { rows: [dose] } = await db.query(
      `SELECT *, scheduled_time > now() + interval '2 hours' AS too_early
       FROM dose_logs WHERE id = $1 FOR UPDATE`, [doseId]);
    if (!dose) throw new HttpError(404, 'Dose not found');
    if (!['pending', 'missed'].includes(dose.status)) throw new HttpError(409, 'Dose already recorded');
    if (dose.too_early) throw new HttpError(409, 'It is too early to record this dose');
    if (action === 'snooze') {
      if (dose.status !== 'pending') throw new HttpError(409, 'A missed dose cannot be snoozed');
      await db.query(
        `UPDATE dose_logs SET snoozed_until = GREATEST(now(), scheduled_time) + interval '10 minutes'
         WHERE id = $1`, [doseId]);
      return { lowStock: null };
    }
    await db.query('UPDATE dose_logs SET status = $2, logged_at = now() WHERE id = $1', [doseId, action]);
    if (action !== 'taken') return { lowStock: null };
    const { rows: [m] } = await db.query(
      `UPDATE medicines SET stock_count = GREATEST(stock_count - units_per_dose, 0)
       WHERE id = $1 RETURNING name, stock_count, refill_threshold`, [dose.medicine_id]);
    return { lowStock: m.stock_count <= m.refill_threshold ? m : null };
  });
  res.json(result);
});

// Notes
app.get('/api/notes', async (req, res) => res.json(await q('SELECT * FROM notes ORDER BY created_at DESC')));
app.post('/api/notes', async (req, res) => {
  const body = String(req.body?.body || '').trim().slice(0, 2000);
  if (!body) throw new HttpError(400, 'Note is empty');
  const [note] = await q('INSERT INTO notes (user_id, body) VALUES (1, $1) RETURNING *', [body]);
  res.status(201).json(note);
});
app.delete('/api/notes/:id', async (req, res) => {
  await q('DELETE FROM notes WHERE id = $1', [id(req.params.id)]);
  res.status(204).end();
});

// AI: plan saves a draft only; confirm is the single place it becomes real
app.post('/api/ai/plan', async (req, res) => {
  const prompt = String(req.body?.prompt || '').trim().slice(0, 1000);
  if (!prompt) throw new HttpError(400, 'Tell me your medicines first');
  const plan = await makePlan(prompt);
  plan.medicines = plan.medicines.map((m) => cleanMedicine(
    { name: m.name, dosage: m.dosage, condition: m.condition, times: m.times, instructions: m.instructions }, today()));
  const [row] = await q(
    `INSERT INTO ai_action_logs (user_id, user_prompt, proposed_plan, safety_warnings, reasoning)
     VALUES (1, $1, $2, $3, $4) RETURNING id`,
    [prompt, JSON.stringify(plan.medicines), JSON.stringify(plan.warnings), plan.reasoning]);
  res.status(201).json({ id: row.id, ...plan });
});
app.post('/api/ai/confirm/:id', requirePin, async (req, res) => {
  const logId = id(req.params.id);
  await tx(async (db) => {
    const { rows: [log] } = await db.query(
      `UPDATE ai_action_logs SET status = 'approved'
       WHERE id = $1 AND status = 'pending_approval' RETURNING proposed_plan`, [logId]);
    if (!log) throw new HttpError(409, 'This draft was already handled');
    for (const m of log.proposed_plan) await insertMedicine(db, m);
  });
  res.json({ ok: true });
});
app.post('/api/ai/reject/:id', async (req, res) => {
  await q(`UPDATE ai_action_logs SET status = 'rejected' WHERE id = $1 AND status = 'pending_approval'`, [id(req.params.id)]);
  res.json({ ok: true });
});

app.use((err, req, res, next) => {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status === 500 ? 'Something went wrong' : err.message });
});

app.listen(process.env.PORT || 4000, () => console.log('API running'));
