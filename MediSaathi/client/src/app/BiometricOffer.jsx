import { useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { useSession } from '../store/session.js';
import { useDevice } from '../store/device.js';
import { useUi } from '../store/ui.js';
import { saveLogin } from '../native/biometric.js';
import { useT } from '../i18n/index.js';
import { Sheet } from '../components/Sheet.jsx';
import { Button } from '../components/Button.jsx';

/** After a password login on the phone: "Use fingerprint next time?" (PLAN §8.3). */
export function BiometricOffer() {
  const t = useT();
  const profile = useSession((s) => s.profile);
  const offer = useDevice((s) => s.offer);
  const clearOffer = useDevice((s) => s.clearOffer);
  const loginSaved = useDevice((s) => s.loginSaved);
  const toast = useUi((s) => s.toast);
  const [busy, setBusy] = useState(false);

  async function yes() {
    setBusy(true);
    try {
      if (await saveLogin(offer.email, offer.password)) {
        loginSaved(offer.email);
        toast(t('bio.enabled'), 'success');
      } else {
        toast(t('bio.notConfirmed'), 'info');
      }
    } catch {
      toast(t('errors.save'), 'error');
    }
    setBusy(false);
    clearOffer();
  }

  return (
    <Sheet open={!!offer && !!profile} onClose={clearOffer} title={t('bio.offerTitle')}>
      <div className="flex flex-col items-center gap-3 pb-4 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-primary-soft text-on-primary-soft">
          <Fingerprint className="size-11" aria-hidden="true" />
        </span>
        <p className="text-ink-muted">{t('bio.offerText')}</p>
      </div>
      <div className="flex flex-col gap-3">
        <Button size="lg" block icon={Fingerprint} loading={busy} onClick={yes}>
          {t('bio.offerYes')}
        </Button>
        <Button size="lg" block variant="outlined" disabled={busy} onClick={clearOffer}>
          {t('bio.offerNo')}
        </Button>
      </div>
    </Sheet>
  );
}
