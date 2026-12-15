import { useEffect, useState } from 'react';
import { RefreshCw, UserPlus, UserRound } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useSession } from '../../store/session.js';
import { useT } from '../../i18n/index.js';
import { Card } from '../../components/Card.jsx';
import { Button } from '../../components/Button.jsx';

const mmss = (ms) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};

/** Patient Profile: linked caregivers + "Invite caregiver" 6-digit code with a 10-minute countdown. */
export function CaregiversCard() {
  const t = useT();
  const caregiverIds = useSession((s) => s.profile?.caregiverIds ?? []);
  const [links, setLinks] = useState([]);
  const [invite, setInvite] = useState(null);
  const [now, setNow] = useState(Date.now());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  // Names come from the server (patients cannot read caregiver profiles). Refetch when the link list changes.
  const idsKey = caregiverIds.join(',');
  useEffect(() => {
    if (!idsKey) return setLinks([]);
    let live = true;
    api('/api/caregiver/links')
      .then((r) => live && setLinks(r.links))
      .catch(() => {});
    // A new caregiver linked: the code was used up.
    setInvite(null);
    return () => {
      live = false;
    };
  }, [idsKey]);

  useEffect(() => {
    if (!invite) return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [invite]);

  async function newCode() {
    setBusy(true);
    setError('');
    try {
      const r = await api('/api/caregiver/invite', { method: 'POST' });
      setInvite({ code: r.code, expiresAt: Date.parse(r.expiresAt) });
      setNow(Date.now());
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  }

  const left = invite ? invite.expiresAt - now : 0;
  const expired = invite && left <= 0;

  return (
    <Card className="flex flex-col gap-4">
      <div>
        <h2 className="ms-section-title">{t('invite.title')}</h2>
        <p className="text-ink-muted">{t('invite.hint')}</p>
      </div>
      {links.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {links.map((l) => (
            <li key={l.uid} className="inline-flex items-center gap-2 text-body-lg font-semibold">
              <UserRound className="size-6 text-primary" aria-hidden="true" />
              {l.name}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-muted">{t('invite.none')}</p>
      )}

      {invite && !expired && (
        <div
          className="rounded-lg bg-primary-soft p-4 text-center text-on-primary-soft"
          aria-live="polite"
        >
          <p className="font-semibold">{t('invite.codeLabel')}</p>
          <p className="my-2 font-display text-display font-bold tracking-[0.25em]">
            {invite.code}
          </p>
          <p>{t('invite.expiresIn', { time: mmss(left) })}</p>
        </div>
      )}
      {expired && <p className="font-semibold text-caution">{t('invite.expired')}</p>}
      {error && (
        <p role="alert" className="ms-field__error">
          {error}
        </p>
      )}
      <Button
        size="lg"
        block
        variant={invite && !expired ? 'outlined' : 'tonal'}
        icon={invite ? RefreshCw : UserPlus}
        loading={busy}
        onClick={newCode}
      >
        {invite ? t('invite.again') : t('invite.button')}
      </Button>
    </Card>
  );
}
