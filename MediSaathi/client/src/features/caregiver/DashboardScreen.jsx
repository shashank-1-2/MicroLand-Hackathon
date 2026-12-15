import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Link2, Users } from 'lucide-react';
import { useSession } from '../../store/session.js';
import { useT } from '../../i18n/index.js';
import { Segmented } from '../../components/Segmented.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { Button } from '../../components/Button.jsx';
import { PatientCard } from './PatientCard.jsx';
import { TopAppBar } from '../../components/TopAppBar.jsx';

/** Caregiver home: live cards for every linked patient. Tab title shows the unread alert count. */
export function DashboardScreen() {
  const t = useT();
  const navigate = useNavigate();
  const patientIds = useSession((s) => s.profile?.patientIds ?? []);
  const [filter, setFilter] = useState('all');
  const [summary, setSummary] = useState({});

  const onSummary = useCallback((uid, s) => {
    setSummary((prev) => {
      const p = prev[uid];
      if (p && p.unread === s.unread && p.attention === s.attention && p.name === s.name)
        return prev;
      return { ...prev, [uid]: s };
    });
  }, []);

  const unread = patientIds.reduce((n, id) => n + (summary[id]?.unread ?? 0), 0);
  useEffect(() => {
    const base = t('app.name');
    document.title = unread ? `(${unread}) ${base}` : base;
    return () => {
      document.title = base;
    };
  }, [unread, t]);

  const shown = patientIds.filter((id) => filter === 'all' || summary[id]?.attention);

  return (
    <div className="flex flex-col gap-4">
      <TopAppBar title={t('cg.title')} />
      {patientIds.length === 0 ? (
        <EmptyState
          icon={Users}
          title={t('cg.emptyTitle')}
          text={t('cg.emptyText')}
          action={
            <Button size="lg" block icon={Link2} onClick={() => navigate('/c/link')}>
              {t('nav.link')}
            </Button>
          }
        />
      ) : (
        <>
          <Segmented
            label={t('cg.filter')}
            value={filter}
            options={[
              { value: 'all', label: t('cg.filterAll') },
              { value: 'attention', label: t('cg.filterAttention') },
            ]}
            onChange={setFilter}
          />
          <ul className="grid gap-3 md:grid-cols-2">
            {patientIds.map((id) => (
              <PatientCard key={id} uid={id} onSummary={onSummary} hidden={!shown.includes(id)} />
            ))}
          </ul>
          {shown.length === 0 && (
            <p className="text-center text-body-lg text-ink-muted">{t('cg.allGood')}</p>
          )}
        </>
      )}
    </div>
  );
}
