/**
 * Wrapping row of toggle chips (one selected), 56 dp, icon + text.
 * @param {{ label: string, value: string, options: { value: string, label: string, icon?: import('react').ComponentType<any> }[], onChange: (v: string) => void }} props
 */
export function FilterChips({ label, value, options, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-3">
      {options.map(({ value: v, label: l, icon: I }) => (
        <button
          key={v}
          type="button"
          aria-pressed={v === value}
          onClick={() => onChange(v)}
          className="ms-filter"
        >
          {I && <I className="size-5 shrink-0" aria-hidden="true" size={22} />}
          {l}
        </button>
      ))}
    </div>
  );
}
