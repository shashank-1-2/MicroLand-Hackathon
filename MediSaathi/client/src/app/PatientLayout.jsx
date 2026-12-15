import { NavLink, Outlet } from 'react-router';
import { OfflineBanner } from '../components/OfflineBanner.jsx';
import { Icon } from '../components/Icon.jsx';
import { useT } from '../i18n/index.js';
import { useKeyboardOpen } from '../hooks/useKeyboardOpen.js';
import { useReminderSync } from '../hooks/useReminderSync.js';
import { useSession } from '../store/session.js';

const TABS = [
  { to: '/p/today', label: 'nav.today', icon: 'today' },
  { to: '/p/meds', label: 'nav.meds', icon: 'meds' },
  { to: '/p/assistant', label: 'nav.askSaathi', icon: 'mic', ask: true },
  { to: '/p/history', label: 'nav.history', icon: 'history' },
  { to: '/p/profile', label: 'nav.profile', icon: 'user' },
];

/**
 * Patient frame (DESIGN.md §6): content column above an 88 dp navigation bar with five tabs;
 * Ask Saathi is the raised haldi button in the middle. The bar hides while the keyboard is open.
 */
export function PatientLayout() {
  const t = useT();
  const keyboardOpen = useKeyboardOpen();
  const uid = useSession((s) => s.user.uid);
  useReminderSync(uid);
  return (
    <div className="ms-patient flex min-h-dvh flex-col">
      <div className="safe-top" />
      <OfflineBanner />
      <main className="mx-auto w-full max-w-[var(--content-max)] flex-1 px-4 pb-[calc(88px+var(--space-7)+env(safe-area-inset-bottom))]">
        <Outlet />
      </main>

      <nav
        aria-label={t('common.main')}
        hidden={keyboardOpen}
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 bg-surface-2"
      >
        <ul className="ms-nav mx-auto max-w-[var(--content-max)] shadow-none">
          {TABS.map(({ to, label, icon, ask }) => (
            <li
              key={to}
              // Ask Saathi starts narrow (its label may wrap) and takes most of any spare room,
              // so the other one-word labels are never cut on a 360 dp phone.
              className={`flex min-w-0 ${ask ? 'flex-[3_1_calc(64*var(--u))]' : 'flex-[1_1_auto]'}`}
            >
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `ms-nav__item ${ask ? 'ms-nav__item--ask' : ''} ${isActive ? 'is-on' : ''}`
                }
              >
                {ask ? (
                  <>
                    <span className="ms-nav__ask">
                      <Icon name={icon} size={32} />
                    </span>
                    {/* keeps the label on the same line as the other tabs' labels */}
                    <span className="ms-nav__pill" aria-hidden="true" />
                  </>
                ) : (
                  <span className="ms-nav__pill">
                    <Icon name={icon} />
                  </span>
                )}
                <span className="ms-nav__label">{t(label)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
