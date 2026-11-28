CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'elderly' CHECK (role IN ('elderly','caregiver')),
  caregiver_pin_hash TEXT,
  theme_pref TEXT NOT NULL DEFAULT 'light' CHECK (theme_pref IN ('light','dark'))
);
CREATE TABLE IF NOT EXISTS medicines (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  name TEXT NOT NULL,
  dosage TEXT NOT NULL,
  condition TEXT NOT NULL DEFAULT '',
  instructions TEXT NOT NULL DEFAULT '',
  times TEXT[] NOT NULL,
  repeat_type TEXT NOT NULL DEFAULT 'daily' CHECK (repeat_type IN ('daily','weekly','monthly','yearly')),
  repeat_every INT NOT NULL DEFAULT 1 CHECK (repeat_every > 0),
  week_days INT[] NOT NULL DEFAULT '{}',
  start_date DATE NOT NULL,
  end_date DATE,
  units_per_dose INT NOT NULL DEFAULT 1 CHECK (units_per_dose > 0),
  stock_count INT NOT NULL DEFAULT 0 CHECK (stock_count >= 0),
  refill_threshold INT NOT NULL DEFAULT 5,
  schedule_from TIMESTAMPTZ NOT NULL DEFAULT now() - interval '1 hour',
  active BOOLEAN NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS dose_logs (
  id SERIAL PRIMARY KEY,
  medicine_id INT NOT NULL REFERENCES medicines(id),
  scheduled_time TIMESTAMPTZ NOT NULL,
  snoozed_until TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','taken','skipped','missed')),
  logged_at TIMESTAMPTZ,
  UNIQUE (medicine_id, scheduled_time)
);
CREATE TABLE IF NOT EXISTS notes (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ai_action_logs (
  id SERIAL PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id),
  user_prompt TEXT NOT NULL,
  proposed_plan JSONB NOT NULL,
  safety_warnings JSONB NOT NULL,
  reasoning TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_approval' CHECK (status IN ('pending_approval','approved','rejected'))
);
INSERT INTO users (id, name) VALUES (1, 'Friend') ON CONFLICT (id) DO NOTHING;
