/** Own icon set (DESIGN.md §5): 24 grid, 2.25 stroke, round caps. Always shown beside a word. */
const PATHS = {
  check: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6L6 18',
  clock: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M12 7.5V12l3 2',
  pill: 'M10.6 3.9a4.6 4.6 0 0 1 6.5 6.5l-6.7 6.7a4.6 4.6 0 0 1-6.5-6.5zM7.2 7.3l6.5 6.5',
  mic: 'M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21',
  today: 'M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 3.5v4M15.5 3.5v4M9 15l2 2 4-4',
  meds: 'M5 5.5h14a1 1 0 0 1 1 1v3H4v-3a1 1 0 0 1 1-1M5 9.5h14v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1zM12 12v5M9.5 14.5h5',
  history: 'M4 12a8 8 0 1 0 2.4-5.7M4 4.5v3.8h3.8M12 8v4.5l3 1.8',
  user: 'M12 4a4 4 0 1 1 0 8a4 4 0 1 1 0-8M4.5 20a7.5 7.5 0 0 1 15 0',
  bell: 'M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5h4',
  bellOff: 'M6 16.5V11c0-1 .2-1.9.7-2.8M9.6 5.5A6 6 0 0 1 18 11v5.5l1.5 2H7M10 20.5h4M4 4l16 16',
  alert: 'M12 4l9 15.5H3zM12 10v4.5M12 17.3v.2',
  octagon: 'M8.3 3.5h7.4l4.8 4.8v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3zM12 8v5M12 16.3v.2',
  info: 'M12 3.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17M12 11v5.5M12 7.8v.2',
  chevron: 'M9.5 5.5L16 12l-6.5 6.5',
  back: 'M19.5 12h-15M10.5 5.5L4 12l6.5 6.5',
  plus: 'M12 5v14M5 12h14',
  undo: 'M9 8.5H15a5 5 0 0 1 0 10h-5M9 4.5L5 8.5l4 4',
  phone:
    'M5 4.5h3.5l1.8 4.5-2.3 1.5a11 11 0 0 0 5.5 5.5l1.5-2.3 4.5 1.8V19a1.5 1.5 0 0 1-1.5 1.5A15.5 15.5 0 0 1 3.5 6A1.5 1.5 0 0 1 5 4.5',
  skip: 'M5 6l7 6-7 6zM13 6l7 6-7 6',
  snooze: 'M12 5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15M9.5 10h5l-5 5h5M5 3.5L2.5 6M19 3.5L21.5 6',
  wifiOff:
    'M3.5 9.5a12.5 12.5 0 0 1 4.3-2.6M12 6.5a12.5 12.5 0 0 1 8.5 3M6.5 13a7.5 7.5 0 0 1 3-1.8M14.5 11.4a7.5 7.5 0 0 1 3 1.6M10 16.3a3 3 0 0 1 4 0M12 19.5v.2M4 4l16 16',
  sunrise:
    'M4 17.5h16M7 17.5a5 5 0 0 1 10 0M12 4.5v3M5.6 9.1l1.8 1.8M18.4 9.1l-1.8 1.8M3 13.5h2M19 13.5h2',
  sun: 'M12 8a4 4 0 1 1 0 8a4 4 0 1 1 0-8M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4',
  sunset: 'M4 17.5h16M7 17.5a5 5 0 0 1 10 0M12 11.5v-7M9 7.5l3-3 3 3M3 13.5h2M19 13.5h2',
  moon: 'M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5',
  fingerprint:
    'M7 6.5a7 7 0 0 1 11 5.5v2M5 10.5a7 7 0 0 0-.2 1.5c0 2 .3 3.8 1 5.5M12 9a3 3 0 0 1 3 3c0 2.5.4 4.8 1.2 7M9 12c0 3 .6 5.6 1.8 8M12 12.5c0 2.2.3 4.2 1 6',
};

/**
 * @param {{ name: keyof typeof PATHS, size?: number, label?: string, className?: string }} props
 * `size` is in dp (scaled with the root font so Large text grows icons too).
 */
export function Icon({ name, size = 28, label, className = '' }) {
  const s = `calc(${size} * var(--u))`;
  return (
    <svg
      className={`ms-icon ${className}`}
      style={{ width: s, height: s }}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.25}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : 'true'}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <path d={PATHS[name] ?? PATHS.info} />
    </svg>
  );
}

/** Make a component from a name, so it can be passed where an icon component is expected. */
export const icon = (name) => {
  const C = (props) => <Icon name={name} {...props} />;
  C.displayName = `Icon(${name})`;
  return C;
};
