/** Stored medicine colours → the six pill tokens (DESIGN.md §2). */
const PILL = { blue: 1, orange: 2, purple: 3, teal: 4, pink: 5, green: 6 };

/** Medicine colour dot (decorative; the name is always shown next to it). */
export function PillDot({ color = 'blue', className = '' }) {
  return (
    <span
      aria-hidden="true"
      className={`ms-dot ${className}`}
      style={{ background: `var(--pill-${PILL[color] ?? 1})` }}
    />
  );
}
