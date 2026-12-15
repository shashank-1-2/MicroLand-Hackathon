import { Icon } from './Icon.jsx';

/**
 * SegmentedButton (DESIGN.md §5): 2–4 joined 56 dp options; the selected one shows a check.
 * Wraps onto more rows at large font sizes instead of overlapping.
 * @param {{ label: import('react').ReactNode, value: string, options: { value: string, label: string, icon?: import('react').ComponentType<any> }[], onChange: (v: string) => void }} props
 */
export function Segmented({ label, value, options, onChange }) {
  return (
    <fieldset className="min-w-0">
      <legend className="ms-field__label mb-2">{label}</legend>
      <div role="radiogroup" className="ms-seg">
        {options.map(({ value: v, label: l, icon: I }) => {
          const on = v === value;
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(v)}
              className={`ms-seg__opt ${on ? 'is-on' : ''}`}
            >
              {on ? (
                <Icon name="check" size={22} />
              ) : (
                I && <I className="size-5 shrink-0" aria-hidden="true" />
              )}
              <span>{l}</span>
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
