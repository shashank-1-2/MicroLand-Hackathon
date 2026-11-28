import { useState } from 'react';
import { api } from '../api.js';
import { useData } from '../useData.js';
import { toNative } from '../bridge.js';

export default function More() {
  const notes = useData('/api/notes');
  const [body, setBody] = useState('');
  const [pin, setPin] = useState('');
  const [message, setMessage] = useState('');

  async function run(work) {
    setMessage('');
    try { await work(); } catch (e) { setMessage(e.message); }
  }

  const addNote = () => run(async () => {
    await api('/api/notes', 'POST', { body });
    setBody('');
    await notes.reload();
  });
  const removeNote = (id) => run(async () => {
    await api(`/api/notes/${id}`, 'DELETE');
    await notes.reload();
  });
  const savePin = () => run(async () => {
    await api('/api/caregiver/pin', 'PUT', { pin });
    setPin('');
    toNative('CLEAR_PIN');
    setMessage('Caregiver PIN saved.');
  });

  return (
    <>
      {message && <p className="card" role="status">{message}</p>}
      <h2>Notes</h2>
      <textarea rows="3" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Doctor visit, symptoms…" />
      <button className="btn btn-main my-3" onClick={addNote} disabled={!body.trim()}>Save note</button>
      {notes.data?.map((n) => (
        <article className="card" key={n.id}>
          <p className="whitespace-pre-wrap">{n.body}</p>
          <p className="soft text-sm">{new Date(n.created_at).toLocaleDateString('en-IN')}</p>
          <button className="btn" onClick={() => removeNote(n.id)}>Delete</button>
        </article>
      ))}
      <h2>Caregiver lock</h2>
      <label>New PIN (4 to 8 digits)
        <input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} />
      </label>
      <button className="btn btn-main" onClick={savePin} disabled={!pin}>Set PIN</button>
    </>
  );
}
