import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { DOCTOR_SUFFIX, DOCTOR_SUFFIX_HI, doctorSuffix } from '@ms/shared';
import { useT } from '../../i18n/index.js';
import { useUi } from '../../store/ui.js';
import { foodKey, hhmmTo12 } from '../../lib/time.js';
import { Card } from '../../components/Card.jsx';
import { Button } from '../../components/Button.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { Icon } from '../../components/Icon.jsx';
import { PillDot } from '../../components/PillDot.jsx';
import { InteractionWarning } from '../../components/InteractionWarning.jsx';
import { WhySheet } from './WhySheet.jsx';

const COLORS = ['blue', 'orange', 'purple', 'teal', 'pink', 'green'];
const reasonsFor = (reasons, brand) =>
  reasons.filter(
    (r) =>
      r.item.toLowerCase().includes(brand.toLowerCase()) ||
      brand.toLowerCase().includes(r.item.toLowerCase()),
  );

/** The server text already ends with the suffix; the warning card renders it on its own line. */
const withoutSuffix = (text) =>
  [DOCTOR_SUFFIX, DOCTOR_SUFFIX_HI].reduce(
    (s, x) => (s.endsWith(x) ? s.slice(0, -x.length).trim() : s),
    text.trim(),
  );

/**
 * The agent's proposal, shown in full before anything is saved (PLAN §10.6).
 * @param {{ proposal: object, busy?: 'approve'|'reject'|null, onApprove: () => void, onReject: () => void }} props
 */
export function ProposalCard({ proposal: p, busy, onApprove, onReject }) {
  const t = useT();
  const language = useUi((s) => s.language);
  const [why, setWhy] = useState(null); // { title, reasons }
  const isSchedule = p.kind === 'schedule' && p.medications.length > 0;

  return (
    <div className="flex flex-col gap-4">
      <Card className="flex flex-col gap-2">
        <h2 className="ms-section-title">
          {isSchedule ? t('assistant.planTitle') : t('assistant.answerTitle')}
        </h2>
        <p className="text-body-lg">{p.summary}</p>
        {p.answer && p.answer !== p.summary && (
          <p className="text-body-lg whitespace-pre-line">{p.answer}</p>
        )}
      </Card>

      {isSchedule && (
        <section className="flex flex-col gap-3">
          <h3 className="ms-group">
            <Icon name="meds" />
            {t('assistant.medicines')}
          </h3>
          {p.medications.map((m, i) => (
            <article key={m.brand} className="ms-dose">
              <div className="ms-dose__body">
                <div className="ms-dose__head">
                  <span className="ms-dose__time">{m.times.map(hhmmTo12).join(', ')}</span>
                </div>
                <h4 className="ms-dose__name">
                  <PillDot color={COLORS[i % COLORS.length]} />
                  <span>{m.brand}</span>
                </h4>
                <p className="ms-dose__meta">
                  {[
                    m.strength,
                    m.generics.join(' + '),
                    t('assistant.perDose', { n: m.dosePerIntake }),
                    t(foodKey(m.mealRelation)),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
              </div>
              <div className="ms-dose__undo">
                <Button
                  variant="text"
                  icon="info"
                  onClick={() =>
                    setWhy({ title: m.brand, reasons: reasonsFor(p.reasons, m.brand) })
                  }
                  aria-label={t('assistant.whyAria', { item: m.brand })}
                >
                  {t('assistant.why')}
                </Button>
              </div>
            </article>
          ))}
          <p className="inline-flex items-center gap-2 font-semibold">
            <Icon name="bell" size={24} />
            {p.reminders.description || t('assistant.reminders', { n: p.reminders.count })}
          </p>
        </section>
      )}

      {p.warnings.length > 0 && (
        <section className="flex flex-col gap-3">
          <h3 className="ms-group">
            <Icon name="alert" />
            {t('assistant.warnings')}
          </h3>
          {p.warnings.map((w, i) => (
            <InteractionWarning
              key={i}
              severity={w.severity}
              pair={w.pair ? w.pair.join(' + ') : ''}
              suffix={doctorSuffix(language)}
              source={w.source}
            >
              {withoutSuffix(w.text)}
            </InteractionWarning>
          ))}
        </section>
      )}

      {p.precautions.length > 0 && (
        <section className="flex flex-col gap-2">
          <h3 className="ms-group">
            <ShieldCheck className="size-7" aria-hidden="true" />
            {t('assistant.precautions')}
          </h3>
          <ul className="ms-card flex flex-col gap-2">
            {p.precautions.map((s, i) => (
              <li key={i} className="flex items-start gap-2">
                <Icon name="check" size={24} className="mt-0.5 text-taken" />
                <span>{s}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isSchedule ? (
        <div className="flex flex-col gap-3">
          <BigButton
            icon="fingerprint"
            loading={busy === 'approve'}
            disabled={!!busy}
            onClick={onApprove}
          >
            {t('assistant.approve')}
          </BigButton>
          <Button
            size="lg"
            block
            variant="outlined"
            icon="x"
            loading={busy === 'reject'}
            disabled={!!busy}
            onClick={onReject}
          >
            {t('assistant.reject')}
          </Button>
        </div>
      ) : (
        <Button size="lg" block variant="outlined" onClick={onReject} disabled={!!busy}>
          {t('assistant.done')}
        </Button>
      )}

      <WhySheet
        open={!!why}
        title={why?.title ?? ''}
        reasons={why?.reasons ?? []}
        onClose={() => setWhy(null)}
      />
    </div>
  );
}
