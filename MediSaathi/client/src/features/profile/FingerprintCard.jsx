import { useState } from 'react';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { Fingerprint } from 'lucide-react';
import { auth } from '../../lib/firebase.js';
import { authMessage } from '../../lib/authErrors.js';
import { saveLogin } from '../../native/biometric.js';
import { requireUnlock, useDevice } from '../../store/device.js';
import { useSession } from '../../store/session.js';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';
import { Card } from '../../components/Card.jsx';
import { Toggle } from '../../components/Toggle.jsx';
import { Sheet } from '../../components/Sheet.jsx';
import { Field } from '../../components/Field.jsx';
import { Button } from '../../components/Button.jsx';

/**
 * Profile (phone only): fingerprint lock + fingerprint sign-in (PLAN §8.3).
 * Turning on asks for the password once (checked with Firebase), then the fingerprint.
 * Turning off asks for the fingerprint, then removes the saved login.
 */
export function FingerprintCard() {
  const t = useT();
  const user = useSession((s) => s.user);
  const {
    ready,
    bioAvailable,
    lockEnabled,
    savedLogin,
    savedEmail,
    loginSaved,
    dropLogin,
    setLockEnabled,
  } = useDevice();
  const toast = useUi((s) => s.toast);
  const [asking, setAsking] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!ready || (!bioAvailable && !lockEnabled)) {
    return ready && !bioAvailable ? (
      <Card className="flex flex-col gap-2">
        <h2 className="ms-section-title">{t('bio.title')}</h2>
        <p className="text-ink-muted">{t('bio.unavailable')}</p>
      </Card>
    ) : null;
  }
  const loginHere = savedLogin && savedEmail === user.email;

  async function turnOff() {
    if (!(await requireUnlock('bio.reasonOff'))) return toast(t('bio.notConfirmed'), 'info');
    await dropLogin();
    setLockEnabled(false);
    toast(t('bio.disabled'), 'success');
  }

  async function turnOn(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await reauthenticateWithCredential(
        auth.currentUser,
        EmailAuthProvider.credential(user.email, password),
      );
      if (await saveLogin(user.email, password)) {
        loginSaved(user.email);
        toast(t('bio.enabled'), 'success');
        setAsking(false);
      } else {
        setError(t('bio.notConfirmed'));
      }
    } catch (err) {
      setError(authMessage(err));
    }
    setPassword('');
    setBusy(false);
  }

  return (
    <Card className="flex flex-col gap-3">
      <h2 className="ms-section-title">{t('bio.title')}</h2>
      <Toggle
        label={t('bio.lock')}
        description={t('bio.lockHint')}
        checked={lockEnabled}
        onChange={(v) => (v ? setAsking(true) : turnOff())}
      />
      {lockEnabled && (
        <p className="text-ink-muted">{t(loginHere ? 'bio.loginOn' : 'bio.loginOff')}</p>
      )}

      <Sheet open={asking} onClose={() => setAsking(false)} title={t('bio.passwordTitle')}>
        <form onSubmit={turnOn} className="flex flex-col gap-4" noValidate>
          <p className="text-ink-muted">{t('bio.passwordText')}</p>
          <Field
            label={t('login.password')}
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={error}
          />
          <Button
            type="submit"
            size="lg"
            block
            icon={Fingerprint}
            loading={busy}
            disabled={!password}
          >
            {t('bio.turnOn')}
          </Button>
          <Button
            size="lg"
            block
            variant="outlined"
            disabled={busy}
            onClick={() => setAsking(false)}
          >
            {t('common.cancel')}
          </Button>
        </form>
      </Sheet>
    </Card>
  );
}
