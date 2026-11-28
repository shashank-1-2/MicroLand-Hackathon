import { useState } from 'react';
import { api, syncAlarms } from '../api.js';
import { useData } from '../useData.js';
import MedicineForm from './MedicineForm.jsx';

export default function Medicines() {
  const { data, error, reload } = useData('/api/medicines');
  const [search, setSearch] = useState('');
  const [lowOnly, setLowOnly] = useState(false);
  const [editing, setEditing] = useState(null); // null | {} | medicine
  const [message, setMessage] = useState('');

  async function done() {
    setEditing(null);
    await reload();
    await syncAlarms().catch(() => {});
  }

  async function remove(m) {
    if (!window.confirm(`Remove ${m.name}?`)) return;
    try {
      await api(`/api/medicines/${m.id}`, 'DELETE');
      await done();
    } catch (e) {
      setMessage(e.message);
    }
  }

  if (editing) return <MedicineForm medicine={editing} onDone={done} onCancel={() => setEditing(null)} />;
  if (!data) return <p>{error || 'Loading…'}</p>;

  const isLow = (m) => m.stock_count <= m.refill_threshold;
  const list = data.filter((m) =>
    `${m.name} ${m.condition}`.toLowerCase().includes(search.toLowerCase()) && (!lowOnly || isLow(m)));

  return (
    <>
      <h2>Medicine cabinet</h2>
      <input placeholder="Search name or condition" value={search} onChange={(e) => setSearch(e.target.value)} />
      <div className="my-3 flex gap-2">
        <button className="btn btn-main flex-1" onClick={() => setEditing({})}>Add medicine</button>
        <button className="btn" onClick={() => setLowOnly(!lowOnly)}>
          {lowOnly ? 'Show all' : `Refills (${data.filter(isLow).length})`}
        </button>
      </div>
      {message && <p className="card" style={{ color: 'var(--bad)' }}>{message}</p>}
      {!list.length && <p className="soft">Nothing here yet.</p>}
      {list.map((m) => (
        <article className="card" key={m.id}>
          <strong className="text-xl">{m.name} · {m.dosage}</strong>
          <p className="soft">{m.condition} {m.times.join(', ')} ({m.repeat_type})</p>
          <p style={{ color: isLow(m) ? 'var(--bad)' : 'var(--ok)' }}>
            {m.stock_count} left{isLow(m) ? ' · refill needed' : ''}
          </p>
          <div className="mt-2 flex gap-2">
            <button className="btn" onClick={() => setEditing(m)}>Edit</button>
            <button className="btn" onClick={() => remove(m)}>Remove</button>
          </div>
        </article>
      ))}
    </>
  );
}
