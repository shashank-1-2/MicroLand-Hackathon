import { useState } from 'react';
import { TZ_DEFAULT } from '@ms/shared';
import { useSession } from '../../store/session.js';
import { useT } from '../../i18n/index.js';
import { Segmented } from '../../components/Segmented.jsx';
import { Card } from '../../components/Card.jsx';
import { TopAppBar } from '../../components/TopAppBar.jsx';
import { useNow, usePatientDoses } from '../caregiver/usePatientToday.js';
import { AdherenceBars } from './AdherenceBars.jsx';
import { MissedDoseList } from './MissedDoseList.jsx';
import { PastMedicines } from './PastMedicines.jsx';
import { HealthRecordTab } from './HealthRecordTab.jsx';

/** Patient History: "Medicines taken" (7-day bars, missed list, past medicines) | "Health record". */
export function HistoryScreen() {
  const t = useT();
  const uid = useSession((s) => s.user.uid);
  const tz = useSession((s) => s.profile?.timezone) ?? TZ_DEFAULT;
  const { today } = useNow(tz);
  const { data: week } = usePatientDoses(uid, today, tz, 7);
  const [tab, setTab] = useState('taken');

  return (
    <div className="flex flex-col gap-4">
      <TopAppBar title={t('history.title')} />
      <Segmented
        label={t('history.view')}
        value={tab}
        options={[
          { value: 'taken', label: t('history.tabTaken') },
          { value: 'record', label: t('history.tabRecord') },
        ]}
        onChange={setTab}
      />
      {tab === 'taken' ? (
        <>
          <Card>
            <AdherenceBars doses={week} today={today} tz={tz} />
          </Card>
          <MissedDoseList doses={week} tz={tz} />
          <PastMedicines uid={uid} />
        </>
      ) : (
        <HealthRecordTab uid={uid} tz={tz} />
      )}
    </div>
  );
}
