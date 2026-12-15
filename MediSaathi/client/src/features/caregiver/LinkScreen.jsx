import { useState } from 'react';
import { useNavigate } from 'react-router';
import { Link2 } from 'lucide-react';
import { linkCodeSchema } from '@ms/shared';
import { api } from '../../lib/api.js';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';
import { Card } from '../../components/Card.jsx';
import { Field } from '../../components/Field.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { TopAppBar } from '../../components/TopAppBar.jsx';

const KNOWN = ['INVITE_INVALID', 'INVITE_EXPIRED', 'RATE_LIMITED', 'OFFLINE'];

/** Caregiver enters the 6-digit code shown on the patient's Profile. */
export function LinkScreen() {
  const t = useT();
  const navigate = useNavigate();
  const toast = useUi((s) => s.toast);
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!linkCodeSchema.safeParse({ code }).success) return setError(t('link.err.format'));
    setError('');
    setBusy(true);
    try {
      const { patientUid, patientName } = await api('/api/caregiver/link', {
        method: 'POST',
        body: { code },
      });
      toast(t('link.done', { name: patientName }), 'success');
      navigate(`/c/patients/${patientUid}`, { replace: true });
    } catch (err) {
      setError(KNOWN.includes(err.code) ? t(`link.err.${err.code}`) : err.message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-[calc(480*var(--u))] flex-col gap-4">
      <TopAppBar title={t('link.title')} />
      <p className="text-body-lg text-ink-muted">{t('link.intro')}</p>
      <form onSubmit={onSubmit} noValidate>
        <Card className="flex flex-col gap-4">
          <Field
            label={t('link.code')}
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            error={error}
            className="[&_input]:text-center [&_input]:font-display [&_input]:text-headline [&_input]:tracking-[0.4em]"
          />
          <BigButton type="submit" icon={Link2} loading={busy}>
            {t('link.submit')}
          </BigButton>
        </Card>
      </form>
    </div>
  );
}
