import { useState } from 'react';
import { doc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { LogOut, Monitor, Moon, Sun } from 'lucide-react';
import {
  DDINTER_SOURCE,
  DEFAULT_MEAL_TIMES,
  disclaimer,
  mealTimesSchema,
  profileFieldsSchema,
} from '@ms/shared';
import { db } from '../../lib/firebase.js';
import { useSession } from '../../store/session.js';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';
import { Card } from '../../components/Card.jsx';
import { Field } from '../../components/Field.jsx';
import { Toggle } from '../../components/Toggle.jsx';
import { Segmented } from '../../components/Segmented.jsx';
import { LanguageSwitch } from '../../components/LanguageSwitch.jsx';
import { ConfirmDialog } from '../../components/ConfirmDialog.jsx';
import { TopAppBar } from '../../components/TopAppBar.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Button } from '../../components/Button.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { CaregiversCard } from './CaregiversCard.jsx';
import { RemindersCard } from './RemindersCard.jsx';
import { FingerprintCard } from './FingerprintCard.jsx';
import { isNative } from '../../lib/platform.js';

const MEALS = ['wake', 'breakfast', 'lunch', 'dinner', 'bed'];

/** Profile for both roles. Meal times only for patients (they anchor the schedule). */
export function ProfileScreen() {
  const t = useT();
  const user = useSession((s) => s.user);
  const profile = useSession((s) => s.profile);
  const logout = useSession((s) => s.logout);
  const { theme, largeText, language, setTheme, setLargeText, toast } = useUi();
  const isPatient = profile.role === 'patient';

  const [name, setName] = useState(profile.name ?? '');
  const [age, setAge] = useState(String(profile.age ?? ''));
  const [meals, setMeals] = useState({ ...DEFAULT_MEAL_TIMES, ...profile.mealTimes });
  const [errors, setErrors] = useState({});
  const [confirmLogout, setConfirmLogout] = useState(false);

  const ref = doc(db, 'users', user.uid);
  // Don't await: offline writes queue and sync later; failures surface as a toast.
  const save = (data, okText) => {
    updateDoc(ref, { ...data, updatedAt: serverTimestamp() }).catch(() =>
      toast(t('errors.save'), 'error'),
    );
    if (okText) toast(okText, 'success');
  };

  function onSave(e) {
    e.preventDefault();
    const p = profileFieldsSchema.safeParse({ name, age, role: profile.role });
    const m = mealTimesSchema.safeParse(meals);
    const next = {};
    if (!p.success) {
      const fe = p.error.flatten().fieldErrors;
      if (fe.name) next.name = t('signup.err.name');
      if (fe.age) next.age = t('signup.err.age');
    }
    if (isPatient && !m.success) next.meals = t('profile.mealsErr');
    setErrors(next);
    if (Object.keys(next).length) return;
    save(
      { name: p.data.name, age: p.data.age, ...(isPatient ? { mealTimes: m.data } : {}) },
      t('profile.saved'),
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <TopAppBar title={t('profile.title')} />

      <form onSubmit={onSave} className="flex flex-col gap-4" noValidate>
        <Card className="flex flex-col gap-4">
          <h2 className="ms-section-title">{t('profile.about')}</h2>
          <Field
            label={t('profile.name')}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={errors.name}
          />
          <Field
            label={t('profile.age')}
            type="number"
            inputMode="numeric"
            min={1}
            max={120}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            error={errors.age}
          />
          <p className="text-label text-ink-muted break-all">
            {t('profile.signedIn', { email: user.email })}
          </p>
        </Card>

        {isPatient && (
          <Card className="flex flex-col gap-4">
            <div>
              <h2 className="ms-section-title">{t('profile.meals')}</h2>
              <p className="text-ink-muted">{t('profile.mealsHint')}</p>
            </div>
            <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-3">
              {MEALS.map((key) => (
                <Field
                  key={key}
                  label={t(`meal.${key}`)}
                  type="time"
                  value={meals[key]}
                  onChange={(e) => setMeals((m) => ({ ...m, [key]: e.target.value }))}
                />
              ))}
            </div>
            {errors.meals && (
              <p role="alert" className="ms-field__error">
                <Icon name="alert" size={22} />
                {errors.meals}
              </p>
            )}
          </Card>
        )}

        <BigButton type="submit" icon="check">
          {t('profile.save')}
        </BigButton>
      </form>

      {isPatient && <CaregiversCard />}

      {isNative && isPatient && <RemindersCard />}
      {isNative && <FingerprintCard />}

      <Card className="flex flex-col gap-4">
        <h2 className="ms-section-title">{t('profile.display')}</h2>
        <LanguageSwitch onChange={(v) => save({ language: v })} />
        <Segmented
          label={t('profile.theme')}
          value={theme}
          options={[
            { value: 'system', label: t('theme.system'), icon: Monitor },
            { value: 'light', label: t('theme.light'), icon: Sun },
            { value: 'dark', label: t('theme.dark'), icon: Moon },
          ]}
          onChange={(v) => {
            setTheme(v);
            save({ theme: v });
          }}
        />
        <Toggle
          label={t('profile.largeText')}
          description={t('profile.largeTextHint')}
          checked={largeText}
          onChange={(v) => {
            setLargeText(v);
            save({ largeText: v });
          }}
        />
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="ms-section-title">{t('profile.aboutApp')}</h2>
        <p className="text-ink-muted">{disclaimer(language)}</p>
        <p className="text-label text-ink-muted">
          {t('profile.ddinter', { source: DDINTER_SOURCE })}
        </p>
      </Card>

      <Button
        size="lg"
        block
        variant="outlined"
        icon={LogOut}
        onClick={() => setConfirmLogout(true)}
      >
        {t('common.logout')}
      </Button>

      <ConfirmDialog
        open={confirmLogout}
        title={t('profile.logoutTitle')}
        confirmLabel={t('profile.logoutYes')}
        cancelLabel={t('profile.stay')}
        confirmIcon={LogOut}
        icon="user"
        danger={false}
        onConfirm={logout}
        onCancel={() => setConfirmLogout(false)}
      >
        {t('profile.logoutText')}
      </ConfirmDialog>
    </div>
  );
}
