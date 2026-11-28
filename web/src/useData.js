import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

// Loads data; falls back to the last saved copy when offline.
export function useData(path) {
  const [state, setState] = useState({ data: null, error: '', offline: false });

  const reload = useCallback(async () => {
    try {
      const data = await api(path);
      try { localStorage.setItem(path, JSON.stringify({ data, day: new Date().toDateString() })); } catch {}
      setState({ data, error: '', offline: false });
    } catch (e) {
      let saved;
      try { saved = JSON.parse(localStorage.getItem(path)); } catch {}
      const usable = !e.status && saved && saved.day === new Date().toDateString();
      setState({ data: usable ? saved.data : null, error: e.status ? e.message : 'No connection', offline: !!usable });
    }
  }, [path]);

  useEffect(() => { reload(); }, [reload]);
  return { ...state, reload };
}
