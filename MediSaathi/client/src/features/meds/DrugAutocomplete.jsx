import { useEffect, useId, useRef, useState } from 'react';
import Fuse from 'fuse.js';
import { Search } from 'lucide-react';
import brandsData from '@data/brands.json';
import { api } from '../../lib/api.js';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';

const localFuse = new Fuse(brandsData.brands, {
  threshold: 0.35,
  ignoreLocation: true,
  ignoreFieldNorm: true,
  keys: ['brand', 'generics'],
});
const searchLocal = (q) => localFuse.search(q, { limit: 8 }).map((r) => r.item);

/**
 * Brand search: server Fuse when online, bundled seed list when offline or on error.
 * @param {{ value: string, onChange: (text: string) => void, onSelect: (drug: object) => void, error?: string }} props
 */
export function DrugAutocomplete({ value, onChange, onSelect, error }) {
  const id = useId();
  const t = useT();
  const online = useUi((s) => s.online);
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const skipNext = useRef(false);

  useEffect(() => {
    if (skipNext.current) {
      skipNext.current = false;
      return undefined;
    }
    const q = value.trim();
    if (q.length < 2) {
      setResults([]);
      return undefined;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      let list;
      if (online) {
        try {
          list = (await api(`/api/drugs/search?q=${encodeURIComponent(q)}&limit=8`)).results;
        } catch {
          list = searchLocal(q);
        }
      } else {
        list = searchLocal(q);
      }
      if (!cancelled) {
        setResults(list);
        setOpen(true);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [value, online]);

  const listId = `${id}-list`;
  const showList = open && results.length > 0;
  const hint = online ? t('form.hintOnline') : t('form.hintOffline');

  return (
    <div className={`ms-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id} className="ms-field__label">
        {t('form.name')}
      </label>
      <div className="relative">
        <div className="ms-field__box">
          <Search className="size-6 shrink-0" aria-hidden="true" />
          <input
            id={id}
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-invalid={!!error || undefined}
            aria-describedby={`${id}-hint`}
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onFocus={() => results.length && setOpen(true)}
            onBlur={() => setTimeout(() => setOpen(false), 150)}
            className="ms-field__input"
          />
        </div>
        {showList && (
          <ul
            id={listId}
            role="listbox"
            className="absolute top-full z-30 mt-1 max-h-96 w-full overflow-y-auto rounded-md border-2 border-outline bg-surface shadow-elev-2"
          >
            {results.map((d) => (
              <li
                key={d.id}
                role="option"
                aria-selected="false"
                className="border-b border-outline-soft last:border-b-0"
              >
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    skipNext.current = true;
                    setOpen(false);
                    onSelect(d);
                  }}
                  className="flex min-h-[var(--touch-lg)] w-full flex-col items-start justify-center px-4 py-2 text-left hover:bg-surface-2"
                >
                  <span className="text-title font-bold">{d.brand}</span>
                  <span className="text-ink-muted">
                    {[d.strength, d.generics.join(' + ')].filter(Boolean).join(' · ')}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <p id={`${id}-hint`} className="ms-field__hint">
        {hint}
      </p>
      {error && (
        <p role="alert" className="ms-field__error">
          {error}
        </p>
      )}
    </div>
  );
}
