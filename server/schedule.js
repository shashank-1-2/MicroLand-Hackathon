// All repeat rules live in this one query fragment. $1 = time zone.
const occurrences = (fromDay, toDay) => `
  SELECT m.id AS medicine_id, m.name, m.dosage,
         (d::date + t::time) AT TIME ZONE $1 AS at
  FROM medicines m
  CROSS JOIN LATERAL generate_series(GREATEST(m.start_date, ${fromDay})::timestamp,
                                     (${toDay})::timestamp, interval '1 day') d
  CROSS JOIN LATERAL unnest(m.times) t
  WHERE m.active
    AND (m.end_date IS NULL OR d::date <= m.end_date)
    AND CASE m.repeat_type
          WHEN 'daily'   THEN (d::date - m.start_date) % m.repeat_every = 0
          WHEN 'weekly'  THEN extract(dow FROM d)::int = ANY(m.week_days)
          WHEN 'monthly' THEN extract(day FROM d) = extract(day FROM m.start_date)
          ELSE to_char(d, 'MM-DD') = to_char(m.start_date, 'MM-DD')
        END
    AND (d::date + t::time) AT TIME ZONE $1 >= m.schedule_from`;

const today = '(now() AT TIME ZONE $1)::date';

// Creates dose rows (last 30 days up to today), then flags overdue ones.
export async function syncDoses(db, tz) {
  await db.query(
    `INSERT INTO dose_logs (medicine_id, scheduled_time)
     SELECT medicine_id, at FROM (${occurrences(`${today} - 30`, today)}) o
     ON CONFLICT DO NOTHING`, [tz]);
  await db.query(
    `UPDATE dose_logs SET status = 'missed'
     WHERE status = 'pending'
       AND COALESCE(snoozed_until, scheduled_time) < now() - interval '60 minutes'`);
}

// Next reminders for the phone: future occurrences plus snoozed doses.
export async function upcoming(db, tz) {
  const { rows } = await db.query(
    `SELECT name, dosage, at FROM (
       SELECT o.name, o.dosage, o.at
       FROM (${occurrences(today, `${today} + 14`)}) o
       LEFT JOIN dose_logs l ON l.medicine_id = o.medicine_id AND l.scheduled_time = o.at
       WHERE o.at > now() AND (l.id IS NULL OR (l.status = 'pending' AND l.snoozed_until IS NULL))
       UNION ALL
       SELECT m.name, m.dosage, l.snoozed_until
       FROM dose_logs l JOIN medicines m ON m.id = l.medicine_id
       WHERE m.active AND l.status = 'pending' AND l.snoozed_until > now()
     ) x ORDER BY at LIMIT 60`, [tz]);
  return rows;
}
