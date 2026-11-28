import { useEffect, useState } from 'react';
import { api, syncAlarms } from '../api.js';
import { toNative } from '../bridge.js';
import { useData } from '../useData.js';

const PARTS = [['Morning', 0, 12], ['Afternoon', 12, 17], ['Evening', 17, 21], ['Night', 21, 24]];
const COLOR = { taken: 'var(--ok)', missed: 'var(--bad)', skipped: 'var(--warn)', pending: 'var(--soft)' };

export default function Today() {
  const { data, error, offline, reload } = useData('/api/doses/today');
  const [message, setMessage] = useState('');

  // Refresh every minute so missed doses show up on their own
  useEffect(() => {
    const timer = setInterval(reload, 60000);
    return () => clearInterval(timer);
  }, [reload]);

  async function mark(dose, action) {
    try {
      const { lowStock } = await api(`/api/doses/${dose.id}/mark`, 'POST', { action });
      if (lowStock) toNative('REFILL_ALERT', lowStock);
      setMessage(lowStock ? `Refill soon: ${lowStock.name} (${lowStock.stock_count} left)` : '');
      await reload();
      await syncAlarms();
    } catch (e) {
      setMessage(e.message);
    }
  }

  if (!data) return <p role="status">{error || 'Loading…'}</p>;
  const taken = data.filter((d) => d.status === 'taken').length;
  const percent = data.length ? Math.round((taken / data.length) * 100) : 0;
  const now = new Date().toTimeString().slice(0, 5);

  return (
    <>
      <section className="card flex items-center gap-4">
        <div className="grid size-24 shrink-0 place-items-center rounded-full"
             style={{ background: `conic-gradient(var(--brand) ${percent}%, var(--line) 0)` }}>
          <div className="grid size-18 place-items-center rounded-full text-xl font-bold"
               style={{ background: 'var(--card)' }}>{taken}/{data.length}</div>
        </div>
        <div>
          <h2 style={{ margin: 0 }}>Your day</h2>
          <p className="soft">{data.length ? `${percent}% of today's doses taken` : 'No doses today'}</p>
        </div>
      </section>
      {offline && <p className="card">Offline: showing the last saved schedule.</p>}
      {message && <p className="card" role="status" style={{ color: 'var(--warn)' }}>{message}</p>}

      {PARTS.map(([title, from, to]) => {
        const doses = data.filter((d) => +d.time.slice(0, 2) >= from && +d.time.slice(0, 2) < to);
        if (!doses.length) return null;
        return (
          <section key={title}>
            <h2>{title}</h2>
            {doses.map((d) => {
              const due = d.status === 'pending' && (d.snoozed_to || d.time) <= now;
              const open = d.status === 'pending' || d.status === 'missed';
              return (
                <article key={d.id} className="card border-l-8!" style={{ borderLeftColor: due ? 'var(--warn)' : COLOR[d.status] }}>
                  <div className="flex justify-between gap-2">
                    <strong className="text-xl">{d.name} · {d.dosage}</strong>
                    <strong>{d.time}</strong>
                  </div>
                  <p className="soft">{d.instructions}</p>
                  <p style={{ color: due ? 'var(--warn)' : COLOR[d.status] }}>
                    {due ? 'Due now' : d.status}{d.snoozed_to && d.status === 'pending' ? ` · snoozed to ${d.snoozed_to}` : ''}
                  </p>
                  {open && !offline && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button className="btn btn-main flex-1" onClick={() => mark(d, 'taken')}>Taken</button>
                      <button className="btn" onClick={() => mark(d, 'skipped')}>Skip</button>
                      {d.status === 'pending' && <button className="btn" onClick={() => mark(d, 'snooze')}>Snooze 10 min</button>}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        );
      })}
    </>
  );
}
