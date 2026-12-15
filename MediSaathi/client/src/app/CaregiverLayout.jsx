import { NavLink, Outlet } from 'react-router';
import { Link2, UserRound } from 'lucide-react';
import { OfflineBanner } from '../components/OfflineBanner.jsx';
import { Icon } from '../components/Icon.jsx';
import { useT } from '../i18n/index.js';

const LINKS = [
  { to: '/c/dashboard', label: 'nav.dashboard', icon: 'today' },
  { to: '/c/link', label: 'nav.link', Lucide: Link2 },
  { to: '/c/profile', label: 'nav.profile', Lucide: UserRound },
];

const linkCls = ({ isActive }) =>
  `flex min-h-[var(--touch-min)] items-center gap-2 rounded-full px-3 font-semibold whitespace-nowrap ${isActive ? 'bg-primary-soft text-on-primary-soft font-bold' : 'text-ink-muted hover:bg-surface-2'}`;

/** Caregiver web (DESIGN.md §6): top header with tab links, same tokens and components. */
export function CaregiverLayout() {
  const t = useT();
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="safe-top z-30 border-b-2 md:sticky md:top-0 border-outline-soft bg-paper">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-2">
          <div className="flex min-h-[var(--touch-min)] min-w-0 flex-wrap items-center gap-2">
            <span className="flex size-10 items-center justify-center rounded-md bg-haldi text-on-haldi">
              <Icon name="pill" size={24} />
            </span>
            <span className="font-display text-title-lg font-bold">{t('app.name')}</span>
            <span className="ms-chip ms-chip--neutral">{t('nav.caregiver')}</span>
          </div>
          <nav aria-label={t('common.main')} className="-mx-2">
            <ul className="flex flex-wrap gap-1 px-2 pb-1">
              {LINKS.map(({ to, label, icon, Lucide }) => (
                <li key={to}>
                  <NavLink to={to} className={linkCls}>
                    {Lucide ? (
                      <Lucide className="size-6 shrink-0" aria-hidden="true" />
                    ) : (
                      <Icon name={icon} size={24} />
                    )}
                    <span>{t(label)}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </header>
      <OfflineBanner />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-2 pb-[calc(var(--space-7)+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>
    </div>
  );
}
