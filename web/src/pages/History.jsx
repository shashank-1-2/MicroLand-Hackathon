import { useState } from 'react';
import { useData } from '../useData.js';

const pad = (n) => String(n).padStart(2, '0');

export default function History() {
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
  });
  const [status, setStatus] = useState('');
  const [medicine, setMedicine] = useState('');
  const [day, setDay] = useState('');

  const [y, m] = month.split('-').map(Number);
  const length = new Date(y, m, 0).getDate();
  const blanks = new Date(y, m - 1, 1).getDay();
  const from = day || `${month}-01`;
  const to = day || `${month}-${length}`;

  const calendar = useData(`/api/doses/calendar?month=${month}`);
  const history = useData(`/api/doses/history?from=${from}&to=${to}&status=${status}&medicineId=${medicine}`);
  const meds = useData('/api/medicines');
  const days = Object.fromEntries((calendar.data || []).map((d) => [d.date, d]));

  function color(d) {
    if (!d) return 'transparent';
    if (d.taken === d.total) return '#2e9e5b';   // green: all taken
    if (d.taken > 0) return '#e8a21a';           // amber: some taken
    return d.missed > 0 ? '#d6453d' : 'transparent'; // red: missed
  }

  function shift(step) {
    const d = new Date(y, m - 1 + step, 1);
    setMonth(`${d.getFullYear()}-${pad(d.getMonth() + 1)}`);
    setDay('');
  }

  return (
    <>
      <h2>Your journey</h2>
      <section className="card">
        <div className="mb-3 flex items-center justify-between">
          <button className="btn" onClick={() => shift(-1)} aria-label="Previous month">‹</button>
          <strong>{new Date(y, m - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</strong>
          <button className="btn" onClick={() => shift(1)} aria-label="Next month">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <span key={i} className="soft">{d}</span>)}
          {Array.from({ length: blanks }, (_, i) => <span key={`b${i}`} />)}
          {Array.from({ length }, (_, i) => {
            const date = `${month}-${pad(i + 1)}`;
            const info = days[date];
            return (
              <button key={date} onClick={() => setDay(day === date ? '' : date)}
                      aria-label={`${date}: ${info ? `${info.taken} of ${info.total} taken` : 'no doses'}`}
                      className="aspect-square rounded-full border-4"
                      style={{ borderColor: color(info), background: day === date ? 'var(--line)' : 'transparent' }}>
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="soft mt-2 text-sm">Green: all taken · Amber: some taken · Red: none taken, missed or skipped</p>
      </section>
      <div className="grid grid-cols-2 gap-2">
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All statuses</option>
          {['taken', 'missed', 'skipped', 'pending'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <select value={medicine} onChange={(e) => setMedicine(e.target.value)} aria-label="Filter by medicine">
          <option value="">All medicines</option>
          {(meds.data || []).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
      </div>
      <h2>{day || 'This month'}</h2>
      {history.error && <p>{history.error}</p>}
      {history.data?.length === 0 && <p className="soft">No records.</p>}
      {history.data?.map((d) => (
        <div className="card flex justify-between gap-2" key={d.id}>
          <span><strong>{d.name}</strong> {d.dosage}<br /><span className="soft">{d.date} {d.time}</span></span>
          <strong>{d.status}</strong>
        </div>
      ))}
    </>
  );
}
