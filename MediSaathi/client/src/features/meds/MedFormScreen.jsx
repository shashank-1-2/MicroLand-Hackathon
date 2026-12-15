import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Trash2 } from 'lucide-react';
import { MED_COLORS, TZ_DEFAULT, buildSchedule, localDateStr, medicationSchema } from '@ms/shared';
import synonymsData from '@data/synonyms.json';
import { useSession } from '../../store/session.js';
import { useUi } from '../../store/ui.js';
import { useMedications } from '../../hooks/useMedications.js';
import { api } from '../../lib/api.js';
import { saveMedication, toWarnings, writeInteractionAlerts } from '../../lib/meds.js';
import { hhmmTo12 } from '../../lib/time.js';
import { useT } from '../../i18n/index.js';
import { Card } from '../../components/Card.jsx';
import { Field } from '../../components/Field.jsx';
import { Segmented } from '../../components/Segmented.jsx';
import { Stepper } from '../../components/Stepper.jsx';
import { PillDot } from '../../components/PillDot.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { Button } from '../../components/Button.jsx';
import { IconButton } from '../../components/IconButton.jsx';
import { TopAppBar } from '../../components/TopAppBar.jsx';
import { Icon } from '../../components/Icon.jsx';
import { DrugAutocomplete } from './DrugAutocomplete.jsx';
import { InteractionSheet } from './InteractionSheet.jsx';

const FREQ = ['once', 'twice', 'thrice', 'bedtime', 'custom'];
const MEAL = [
  ['before', 'food.before'],
  ['after', 'food.after'],
  ['any', 'food.anyShort'],
];
const norm = (g) => synonymsData.synonyms[g.toLowerCase().trim()] ?? g.toLowerCase().trim();

/** Add a medicine: autocomplete → auto times → save (+ 7-day doses) → interaction check. */
export function MedFormScreen() {
  const navigate = useNavigate();
  const t = useT();
  const user = useSession((s) => s.user);
  const profile = useSession((s) => s.profile);
  const toast = useUi((s) => s.toast);
  const { data: meds } = useMedications(user.uid);
  const tz = profile.timezone ?? TZ_DEFAULT;

  const [f, setF] = useState({
    brandName: '',
    generics: '',
    strength: '',
    form: 'tablet',
    frequency: 'once',
    mealRelation: 'any',
    times: buildSchedule({ frequency: 'once', mealRelation: 'any' }, profile.mealTimes),
    dosePerIntake: 1,
    stockCount: 30,
    refillThreshold: 5,
    color: 'blue',
    notes: '',
  });
  const [errors, setErrors] = useState({});
  const [warnings, setWarnings] = useState([]);
  const set = (k) => (v) => setF((s) => ({ ...s, [k]: v?.target ? v.target.value : v }));

  // Auto-fill times from meal times whenever frequency / meal relation change (not for custom).
  useEffect(() => {
    if (f.frequency === 'custom') return;
    setF((s) => ({
      ...s,
      times: buildSchedule(
        { frequency: s.frequency, mealRelation: s.mealRelation },
        profile.mealTimes,
      ),
    }));
  }, [f.frequency, f.mealRelation, profile.mealTimes]);

  function onSelectDrug(d) {
    setF((s) => ({
      ...s,
      brandName: d.brand,
      generics: d.generics.join(', '),
      strength: d.strength ?? '',
      form: d.form ?? 'tablet',
      frequency: d.defaultFrequency ?? s.frequency,
      mealRelation: d.defaultMealRelation ?? s.mealRelation,
    }));
  }

  function setTime(i, v) {
    setF((s) => ({ ...s, times: s.times.map((tm, j) => (j === i ? v : tm)) }));
  }

  async function checkInteractions(newMed) {
    const all = [...meds, newMed];
    const generics = [...new Set(all.flatMap((m) => m.generics))];
    if (generics.length < 2) return [];
    try {
      const res = await api('/api/interactions/check', { method: 'POST', body: { generics } });
      return toWarnings(res.interactions, all, norm);
    } catch {
      toast(t('form.checkErr'), 'info');
      return [];
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    const parsed = medicationSchema.safeParse({
      ...f,
      generics: f.generics
        .split(',')
        .map((g) => g.trim())
        .filter(Boolean),
      times: [...new Set(f.times.filter(Boolean))].sort(),
      startDate: localDateStr(new Date(), tz),
      endDate: null,
    });
    if (!parsed.success) {
      const fe = parsed.error.flatten().fieldErrors;
      setErrors({
        brandName: fe.brandName && t('form.err.name'),
        generics: fe.generics && t('form.err.generics'),
        times: fe.times && t('form.err.times'),
      });
      return;
    }
    setErrors({});
    const med = parsed.data;
    const { doses, done } = saveMedication(user.uid, med, tz);
    done.catch(() => toast(t('form.saveErr'), 'error'));
    toast(t('form.saved', { brand: med.brandName, n: doses }), 'success');

    const found = await checkInteractions(med);
    if (found.length) {
      writeInteractionAlerts(user.uid, found);
      setWarnings(found);
    } else {
      navigate('/p/today');
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <TopAppBar title={t('form.title')} back="/p/meds" backLabel={t('form.back')} />

      <form onSubmit={onSubmit} className="flex flex-col gap-4" noValidate>
        <Card className="flex flex-col gap-4">
          <DrugAutocomplete
            value={f.brandName}
            onChange={set('brandName')}
            onSelect={onSelectDrug}
            error={errors.brandName}
          />
          <Field
            label={t('form.inside')}
            hint={t('form.insideHint')}
            value={f.generics}
            onChange={set('generics')}
            error={errors.generics}
          />
          <Field
            label={t('form.strength')}
            placeholder={t('form.strengthPh')}
            value={f.strength}
            onChange={set('strength')}
          />
        </Card>

        <Card className="flex flex-col gap-4">
          <Segmented
            label={t('form.often')}
            value={f.frequency}
            options={FREQ.map((v) => ({ value: v, label: t(`freq.${v}`) }))}
            onChange={set('frequency')}
          />
          <Segmented
            label={t('form.food')}
            value={f.mealRelation}
            options={MEAL.map(([v, k]) => ({ value: v, label: t(k) }))}
            onChange={set('mealRelation')}
          />
          <fieldset className="flex flex-col gap-2">
            <legend className="ms-field__label mb-1">{t('form.times')}</legend>
            {f.times.map((tm, i) => (
              <div key={i} className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <div className="ms-field__box min-w-[9rem] flex-1">
                  <Icon name="clock" size={24} />
                  <input
                    type="time"
                    aria-label={t('form.timeN', { n: i + 1 })}
                    value={tm}
                    onChange={(e) => setTime(i, e.target.value)}
                    className="ms-field__input"
                  />
                </div>
                <span className="shrink-0 text-ink-muted">{tm ? hhmmTo12(tm) : ''}</span>
                {f.frequency === 'custom' && f.times.length > 1 && (
                  <IconButton
                    icon={Trash2}
                    label={t('form.removeTime', { n: i + 1 })}
                    onClick={() =>
                      setF((s) => ({ ...s, times: s.times.filter((_, j) => j !== i) }))
                    }
                    className="text-missed"
                  />
                )}
              </div>
            ))}
            {f.frequency === 'custom' && f.times.length < 8 && (
              <Button
                variant="text"
                icon="plus"
                onClick={() => setF((s) => ({ ...s, times: [...s.times, '12:00'] }))}
              >
                {t('form.addTime')}
              </Button>
            )}
            {errors.times && (
              <p role="alert" className="ms-field__error">
                <Icon name="alert" size={22} />
                {errors.times}
              </p>
            )}
          </fieldset>
        </Card>

        <Card className="flex flex-col gap-4">
          <Stepper
            label={t('form.perDose')}
            value={f.dosePerIntake}
            onChange={set('dosePerIntake')}
            min={0.5}
            max={10}
            step={0.5}
          />
          <Stepper
            label={t('form.stock')}
            value={f.stockCount}
            onChange={set('stockCount')}
            min={0}
            max={1000}
          />
          <Stepper
            label={t('form.refill')}
            value={f.refillThreshold}
            onChange={set('refillThreshold')}
            min={0}
            max={100}
          />
          <fieldset>
            <legend className="ms-field__label mb-2">{t('form.color')}</legend>
            <div role="radiogroup" className="flex flex-wrap gap-3">
              {MED_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={f.color === c}
                  aria-label={t(`color.${c}`)}
                  onClick={() => set('color')(c)}
                  className={`flex size-[var(--touch-min)] items-center justify-center rounded-full border-3 ${f.color === c ? 'border-ink bg-surface-2' : 'border-outline-soft'}`}
                >
                  <PillDot color={c} className="!size-8" />
                </button>
              ))}
            </div>
          </fieldset>
          <Field
            label={t('form.notes')}
            value={f.notes}
            onChange={set('notes')}
            maxLength={200}
            multiline
            rows={3}
          />
        </Card>

        <BigButton type="submit" icon="check">
          {t('form.save')}
        </BigButton>
      </form>

      <InteractionSheet
        warnings={warnings}
        onClose={() => {
          setWarnings([]);
          navigate('/p/today');
        }}
      />
    </div>
  );
}
