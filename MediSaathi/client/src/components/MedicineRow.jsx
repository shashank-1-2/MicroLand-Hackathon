import { PillDot } from './PillDot.jsx';
import { StatusChip } from './StatusChip.jsx';

/**
 * MedicineRow (DESIGN.md §5): 80 dp; low stock shows a caution chip.
 * @param {{ name: string, meta?: import('react').ReactNode, sub?: import('react').ReactNode, color?: string, low?: boolean, trailing?: import('react').ReactNode }} props
 */
export function MedicineRow({ name, meta, sub, color, low = false, trailing }) {
  return (
    <div className="ms-row">
      <PillDot color={color} />
      <div className="ms-row__text">
        <span className="ms-row__title">{name}</span>
        {meta && <span className="ms-row__meta">{meta}</span>}
        {(sub || low) && (
          <span className="mt-1 flex flex-wrap items-center gap-2">
            {low && <StatusChip status="low" />}
            {sub && <span className="ms-row__meta">{sub}</span>}
          </span>
        )}
      </div>
      {trailing}
    </div>
  );
}
