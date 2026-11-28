import { useEffect, useState } from 'react';
import { api, syncAlarms } from './api.js';
import { toNative } from './bridge.js';
import Today from './pages/Today.jsx';
import Medicines from './pages/Medicines.jsx';
import History from './pages/History.jsx';
import Assistant from './pages/Assistant.jsx';
import More from './pages/More.jsx';

const TABS = [
  ['Today', '☀️', Today], ['Cabinet', '💊', Medicines], ['Journey', '📅', History],
  ['Helper', '✨', Assistant], ['More', '⚙️', More],
];

export default function App() {
  const [tab, setTab] = useState(0);
  const [theme, setTheme] = useState('light');
  const Page = TABS[tab][2];

  useEffect(() => {
    api('/api/profile').then((p) => setTheme(p.theme_pref)).catch(() => {});
    syncAlarms().catch(() => {});
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    toNative('TOGGLE_THEME', theme);
  }, [theme]);

  function toggleTheme() {
    const next = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    api('/api/profile/theme', 'PUT', { theme: next }).catch(() => {});
  }

  return (
    <div className="mx-auto max-w-2xl px-4 pb-28">
      <header className="flex items-center justify-between py-4">
        <strong className="text-2xl" style={{ fontFamily: 'Georgia, serif', color: 'var(--brand)' }}>DoseDay</strong>
        <button className="btn" onClick={toggleTheme}>{theme === 'dark' ? 'Light' : 'Dark'}</button>
      </header>
      <main><Page /></main>
      <nav className="fixed inset-x-0 bottom-0 flex justify-center border-t p-2"
           style={{ background: 'var(--card)', borderColor: 'var(--line)' }}>
        {TABS.map(([label, icon], i) => (
          <button key={label} onClick={() => setTab(i)} aria-current={i === tab ? 'page' : undefined}
                  className="min-w-0 max-w-32 flex-1 rounded-2xl py-1 text-sm font-bold"
                  style={i === tab ? { background: 'var(--brand)', color: 'var(--on-brand)' } : undefined}>
            <div className="text-xl" aria-hidden="true">{icon}</div>{label}
          </button>
        ))}
      </nav>
    </div>
  );
}
