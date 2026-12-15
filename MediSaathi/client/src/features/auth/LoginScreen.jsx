import { useState } from 'react';
import { Link } from 'react-router';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { Fingerprint, LogIn } from 'lucide-react';
import { auth } from '../../lib/firebase.js';
import { authMessage } from '../../lib/authErrors.js';
import { isNative } from '../../lib/platform.js';
import { readSavedLogin } from '../../native/biometric.js';
import { useDevice } from '../../store/device.js';
import { AuthShell } from './AuthShell.jsx';
import { Field } from '../../components/Field.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { Button } from '../../components/Button.jsx';
import { LanguageSwitch } from '../../components/LanguageSwitch.jsx';
import { Banner } from '../../components/Banner.jsx';
import { useT } from '../../i18n/index.js';

const STALE = [
  'auth/invalid-credential',
  'auth/wrong-password',
  'auth/user-not-found',
  'auth/user-disabled',
];

export function LoginScreen() {
  const t = useT();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(null);
  const { ready, bioAvailable, savedLogin, savedEmail, offerLogin, dropLogin } = useDevice();
  const showFingerprint = isNative && ready && savedLogin;

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy('password');
    const mail = email.trim();
    try {
      await signInWithEmailAndPassword(auth, mail, password);
      // Phone: offer fingerprint sign-in unless this account already has it (PLAN §8.3).
      if (isNative && bioAvailable && !(savedLogin && savedEmail === mail))
        offerLogin(mail, password);
      // PublicOnly redirects once the profile loads.
    } catch (err) {
      setError(authMessage(err));
      setBusy(null);
    }
  }

  async function onFingerprint() {
    setError('');
    setBusy('fingerprint');
    const creds = await readSavedLogin();
    if (!creds) return setBusy(null); // cancelled
    try {
      await signInWithEmailAndPassword(auth, creds.email, creds.password);
    } catch (err) {
      // Password changed or account gone: the saved login is useless now.
      if (STALE.includes(err?.code)) {
        await dropLogin();
        setError(t('bio.loginStale'));
      } else {
        setError(authMessage(err));
      }
      setBusy(null);
    }
  }

  return (
    <AuthShell title={t('login.title')} subtitle={t('login.subtitle')}>
      <LanguageSwitch />
      {showFingerprint && (
        <>
          <Button
            size="xl"
            block
            icon={Fingerprint}
            loading={busy === 'fingerprint'}
            disabled={!!busy}
            onClick={onFingerprint}
          >
            {t('bio.signIn')}
          </Button>
          <p className="text-center text-ink-muted">{t('bio.orPassword')}</p>
        </>
      )}
      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Field
          label={t('login.email')}
          type="email"
          autoComplete="email"
          inputMode="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <Field
          label={t('login.password')}
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <Banner tone="error">{error}</Banner>}
        <BigButton
          type="submit"
          variant={showFingerprint ? 'outlined' : 'filled'}
          icon={LogIn}
          loading={busy === 'password'}
          disabled={!!busy}
        >
          {t('login.submit')}
        </BigButton>
      </form>
      <p className="text-center">
        {t('login.new')}{' '}
        <Link
          to="/signup"
          className="inline-flex min-h-[var(--touch-min)] items-center font-bold text-primary underline underline-offset-4"
        >
          {t('login.create')}
        </Link>
      </p>
    </AuthShell>
  );
}
