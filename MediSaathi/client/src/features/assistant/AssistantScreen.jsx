import { useState } from 'react';
import { useNavigate } from 'react-router';
import { RotateCcw } from 'lucide-react';
import { useUi } from '../../store/ui.js';
import { requireUnlock } from '../../store/device.js';
import { useT } from '../../i18n/index.js';
import { approveProposal, propose, rejectProposal } from '../../lib/agent.js';
import { BigButton } from '../../components/BigButton.jsx';
import { Button } from '../../components/Button.jsx';
import { Card } from '../../components/Card.jsx';
import { EmptyState } from '../../components/EmptyState.jsx';
import { TopAppBar } from '../../components/TopAppBar.jsx';
import { Field } from '../../components/Field.jsx';
import { Banner } from '../../components/Banner.jsx';
import { icon } from '../../components/Icon.jsx';
import { MicButton } from './MicButton.jsx';
import { ProposalCard } from './ProposalCard.jsx';
import { EmergencyCard } from './EmergencyCard.jsx';

const WifiOffIcon = icon('wifiOff');
const CHIPS = ['assistant.chip.schedule', 'assistant.chip.tonight', 'assistant.chip.safe'];

/** AI assistant: goal (voice or text) → proposal → Approve / Reject. Approve is the only write path. */
export function AssistantScreen() {
  const t = useT();
  const navigate = useNavigate();
  const language = useUi((s) => s.language);
  const online = useUi((s) => s.online);
  const toast = useUi((s) => s.toast);
  const [goal, setGoal] = useState('');
  const [state, setState] = useState({ phase: 'idle' }); // idle | loading | proposal | emergency | error
  const [busy, setBusy] = useState(null);

  async function send(text = goal) {
    const g = text.trim();
    if (g.length < 3) return;
    setState({ phase: 'loading' });
    try {
      const r = await propose(g, language);
      setState(
        r.emergency
          ? { phase: 'emergency', message: r.message }
          : { phase: 'proposal', id: r.proposalId, proposal: r.proposal },
      );
    } catch (e) {
      setState({ phase: 'error', message: e.message });
    }
  }

  async function approve() {
    // Fingerprint before the only write path (PLAN §10.6); no-op when the lock is off or on web.
    if (!(await requireUnlock('bio.reasonApprove'))) {
      toast(t('bio.notConfirmed'), 'info');
      return;
    }
    setBusy('approve');
    try {
      const r = await approveProposal(state.id);
      toast(
        t('assistant.approved', { meds: r.medicationIds.length, doses: r.doseEventsCreated }),
        'success',
      );
      navigate('/p/today');
    } catch (e) {
      toast(e.message, 'error');
      setBusy(null);
    }
  }

  async function reject() {
    if (state.proposal.kind === 'schedule' && state.proposal.medications.length) {
      setBusy('reject');
      await rejectProposal(state.id).catch(() => {});
      toast(t('assistant.rejected'), 'info');
    }
    setBusy(null);
    setState({ phase: 'idle' });
    setGoal('');
  }

  if (!online) {
    return (
      <div className="flex flex-col gap-4">
        <TopAppBar title={t('nav.askSaathi')} back="/p/today" />
        <EmptyState
          icon={WifiOffIcon}
          title={t('assistant.offlineTitle')}
          text={t('assistant.offlineText')}
          action={
            <Button size="lg" block icon="plus" onClick={() => navigate('/p/meds/new')}>
              {t('assistant.addManually')}
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <TopAppBar title={t('nav.askSaathi')} back="/p/today" />

      {(state.phase === 'idle' || state.phase === 'error') && (
        <>
          <p className="text-body-lg text-ink-muted">{t('assistant.intro')}</p>
          <MicButton onText={(s) => setGoal((g) => (g ? `${g} ${s}` : s))} />
          <Field
            id="goal"
            label={t('assistant.inputLabel')}
            multiline
            rows={3}
            maxLength={500}
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            placeholder={t('assistant.placeholder')}
          />
          <div
            className="flex flex-wrap gap-3"
            role="group"
            aria-label={t('assistant.suggestions')}
          >
            {CHIPS.map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setGoal(t(k));
                  send(t(k));
                }}
                className="ms-filter text-left"
              >
                {t(k)}
              </button>
            ))}
          </div>
          {state.phase === 'error' && (
            <div className="flex flex-col gap-3">
              <Banner tone="error" title={t('assistant.failed')}>
                {state.message}
              </Banner>
              <div className="flex flex-wrap gap-3">
                <Button variant="tonal" icon={RotateCcw} onClick={() => send()}>
                  {t('common.tryAgain')}
                </Button>
                <Button variant="outlined" icon="plus" onClick={() => navigate('/p/meds/new')}>
                  {t('assistant.addManually')}
                </Button>
              </div>
            </div>
          )}
          <BigButton icon="check" disabled={goal.trim().length < 3} onClick={() => send()}>
            {t('assistant.send')}
          </BigButton>
        </>
      )}

      {state.phase === 'loading' && (
        <Card role="status" aria-live="polite" className="flex items-center gap-4">
          <span className="ms-spin !size-9 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="text-title font-bold">{t('assistant.loading')}</p>
            <p className="text-ink-muted">{t('assistant.loadingSteps')}</p>
          </div>
        </Card>
      )}

      {state.phase === 'emergency' && (
        <>
          <EmergencyCard message={state.message} />
          <Button
            size="lg"
            block
            variant="outlined"
            icon="back"
            onClick={() => setState({ phase: 'idle' })}
          >
            {t('assistant.back')}
          </Button>
        </>
      )}

      {state.phase === 'proposal' && (
        <ProposalCard proposal={state.proposal} busy={busy} onApprove={approve} onReject={reject} />
      )}
    </div>
  );
}
