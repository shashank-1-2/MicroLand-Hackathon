import { useEffect, useState } from 'react';
import { api, syncAlarms } from '../api.js';
import { isNative, onNative, toNative } from '../bridge.js';

export default function Assistant() {
  const [text, setText] = useState('');
  const [draft, setDraft] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => onNative('TRANSCRIPT', setText), []);

  function listen() {
    if (isNative()) return toNative('START_VOICE');
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return setMessage('Voice is not supported in this browser. Please type.');
    const r = new Recognition();
    r.lang = 'en-IN';
    r.onresult = (e) => setText(e.results[0][0].transcript);
    r.onerror = () => setMessage('Could not hear you. Please try again.');
    r.start();
  }

  async function run(work) {
    setBusy(true);
    setMessage('');
    try { await work(); } catch (e) { setMessage(e.message); }
    setBusy(false);
  }

  const plan = () => run(async () => setDraft(await api('/api/ai/plan', 'POST', { prompt: text })));

  const approve = () => run(async () => {
    await api(`/api/ai/confirm/${draft.id}`, 'POST');
    setDraft(null);
    setText('');
    setMessage('Saved. Your reminders are set.');
    await syncAlarms();
  });

  const discard = () => run(async () => {
    await api(`/api/ai/reject/${draft.id}`, 'POST');
    setDraft(null);
  });

  return (
    <>
      <h2>Helper</h2>
      <p className="soft">Say or type your medicines with their doses. Nothing is saved until you approve.</p>
      <textarea rows="4" value={text} onChange={(e) => setText(e.target.value)}
                placeholder="I take Amlodipine 5mg and Metformin 500mg" />
      <div className="my-3 flex gap-2">
        <button className="btn" onClick={listen}>🎤 Speak</button>
        <button className="btn btn-main flex-1" onClick={plan} disabled={busy || !text.trim()}>
          {busy ? 'Working…' : 'Make a plan'}
        </button>
      </div>
      {message && <p className="card" role="status">{message}</p>}
      {draft && (
        <section className="card" aria-label="Draft plan">
          <h2 style={{ marginTop: 0 }}>Draft plan</h2>
          {draft.medicines.map((m, i) => (
            <p key={i}><strong>{m.name} {m.dosage}</strong> at {m.times.join(', ')}<br />
              <span className="soft">{m.instructions}</span></p>
          ))}
          {draft.warnings.map((w, i) => (
            <p key={i} className="my-2 rounded-xl border-2 p-3" style={{ borderColor: 'var(--warn)' }}>
              <strong style={{ color: 'var(--warn)' }}>Ask your doctor or pharmacist: </strong>{w}
            </p>
          ))}
          <p><strong>Why this plan?</strong> {draft.reasoning}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button className="btn btn-main flex-1" onClick={approve} disabled={busy}>Approve and set reminders</button>
            <button className="btn" onClick={discard} disabled={busy}>Discard</button>
          </div>
          <p className="soft mt-2">To change a time, approve and then edit it in the Cabinet.</p>
        </section>
      )}
    </>
  );
}
