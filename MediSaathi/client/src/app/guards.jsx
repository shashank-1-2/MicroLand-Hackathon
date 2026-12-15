import { Navigate, Outlet, useLocation } from 'react-router';
import { AlertTriangle } from 'lucide-react';
import { useSession, homeFor } from '../store/session.js';
import { Splash } from './Splash.jsx';
import { Button } from '../components/Button.jsx';
import { useT } from '../i18n/index.js';

/** Waits for the first auth callback; signed-out users go to /login. */
export function RequireAuth({ children }) {
  const authReady = useSession((s) => s.authReady);
  const user = useSession((s) => s.user);
  const location = useLocation();
  if (!authReady) return <Splash />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children ?? <Outlet />;
}

function ProfileError({ code }) {
  const logout = useSession((s) => s.logout);
  const t = useT();
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-4 text-center">
      <AlertTriangle className="size-12 text-missed" aria-hidden="true" />
      <h1 className="text-title-lg font-bold">{t('errors.profileTitle')}</h1>
      <p className="text-body-lg text-ink-muted">{t('errors.profileText', { code })}</p>
      <Button size="lg" block onClick={() => window.location.reload()}>
        {t('common.tryAgain')}
      </Button>
      <Button size="lg" block variant="outlined" onClick={logout}>
        {t('common.logout')}
      </Button>
    </main>
  );
}

/** Waits for the profile; missing profile → finish signup; wrong role → that role's home. */
export function RequireRole({ role, children }) {
  const profileReady = useSession((s) => s.profileReady);
  const profile = useSession((s) => s.profile);
  const profileError = useSession((s) => s.profileError);
  if (!profileReady) return <Splash labelKey="splash.profile" />;
  if (profileError) return <ProfileError code={profileError} />;
  if (!profile) return <Navigate to="/signup" replace />;
  if (profile.role !== role) return <Navigate to={homeFor(profile.role)} replace />;
  return children ?? <Outlet />;
}

/** `/` → login, finish-signup, or the role's home. */
export function RootRedirect() {
  const authReady = useSession((s) => s.authReady);
  const user = useSession((s) => s.user);
  const profileReady = useSession((s) => s.profileReady);
  const profile = useSession((s) => s.profile);
  const profileError = useSession((s) => s.profileError);
  if (!authReady) return <Splash />;
  if (!user) return <Navigate to="/login" replace />;
  if (!profileReady) return <Splash labelKey="splash.profile" />;
  if (profileError) return <ProfileError code={profileError} />;
  if (!profile) return <Navigate to="/signup" replace />;
  return <Navigate to={homeFor(profile.role)} replace />;
}

/** Login/signup: a fully signed-up user is sent home. */
export function PublicOnly({ children }) {
  const authReady = useSession((s) => s.authReady);
  const user = useSession((s) => s.user);
  const profile = useSession((s) => s.profile);
  if (!authReady) return <Splash />;
  if (user && profile) return <Navigate to={homeFor(profile.role)} replace />;
  return children ?? <Outlet />;
}
