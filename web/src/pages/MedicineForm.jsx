import { useState } from 'react';
import { api } from '../api.js';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const BLANK = { name: '', dosage: '', condition: '', instructions: '', times: ['08:00'], repeat_type: 'daily',
  repeat_every: 1, week_days: [], start_date: '', end_date: '', units_per_dose: 1, stock_count: 0, refill_threshold: 5 };

export default function MedicineForm({ medicine, onDone, onCancel }) {
  const [form, setForm] = useState({ ...BLANK, ...medicine, end_date: medicine.end_date || '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const field = (label, key, type = 'text', extra = {}) => (
    <label>{label}
      <input type={type} value={form[key]} onChange={(e) => set(key, e.target.value)} {...extra} />
    </label>
  );

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    try {
      await api(medicine.id ? `/api/medicines/${medicine.id}` : '/api/medicines', medicine.id ? 'PUT' : 'POST', form);
      await onDone();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save}>
      <h2>{medicine.id ? 'Edit medicine' : 'Add medicine'}</h2>
      {field('Name', 'name', 'text', { required: true })}
      {field('Dosage (e.g. 500mg)', 'dosage', 'text', { required: true })}
      {field('Condition', 'condition')}
      {field('Instructions (e.g. After food)', 'instructions')}
      <fieldset className="card">
        <legend><strong>Times</strong></legend>
        {form.times.map((t, i) => (
          <div className="mb-2 flex gap-2" key={i}>
            <input type="time" required value={t} aria-label={`Time ${i + 1}`}
                   onChange={(e) => set('times', form.times.map((x, j) => (j === i ? e.target.value : x)))} />
            {form.times.length > 1 && (
              <button type="button" className="btn" onClick={() => set('times', form.times.filter((_, j) => j !== i))}>✕</button>
            )}
          </div>
        ))}
        <button type="button" className="btn" onClick={() => set('times', [...form.times, '20:00'])}>Add time</button>
      </fieldset>
      <label>Repeat
        <select value={form.repeat_type} onChange={(e) => set('repeat_type', e.target.value)}>
          {['daily', 'weekly', 'monthly', 'yearly'].map((r) => <option key={r}>{r}</option>)}
        </select>
      </label>
      {form.repeat_type === 'daily' && field('Every how many days', 'repeat_every', 'number', { min: 1 })}
      {form.repeat_type === 'weekly' && (
        <div className="mb-3 flex flex-wrap gap-2">
          {DAYS.map((d, i) => {
            const on = form.week_days.includes(i);
            return (
              <button type="button" key={d} aria-pressed={on} className={`btn ${on ? 'btn-main' : ''}`}
                      onClick={() => set('week_days', on ? form.week_days.filter((x) => x !== i) : [...form.week_days, i])}>
                {d}
              </button>
            );
          })}
        </div>
      )}
      {field('Start date (blank = today)', 'start_date', 'date')}
      {field('End date (blank = ongoing)', 'end_date', 'date')}
      {field('Tablets per dose', 'units_per_dose', 'number', { min: 1 })}
      {field('Tablets in stock', 'stock_count', 'number', { min: 0 })}
      {field('Alert me when stock reaches', 'refill_threshold', 'number', { min: 0 })}
      {error && <p className="card" role="alert" style={{ color: 'var(--bad)' }}>{error}</p>}
      <div className="flex gap-2">
        <button className="btn btn-main flex-1" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        <button type="button" className="btn" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}
