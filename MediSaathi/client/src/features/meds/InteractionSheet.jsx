import { Sheet } from '../../components/Sheet.jsx';
import { InteractionWarning } from '../../components/InteractionWarning.jsx';
import { BigButton } from '../../components/BigButton.jsx';
import { useT } from '../../i18n/index.js';
import { useUi } from '../../store/ui.js';
import { doctorSuffix } from '@ms/shared';

/** Non-blocking warning sheet after saving a medicine. */
export function InteractionSheet({ warnings, onClose }) {
  const t = useT();
  const language = useUi((s) => s.language);
  return (
    <Sheet open={warnings.length > 0} onClose={onClose} title={t('ix.title')}>
      <p className="mb-4 text-ink-muted">{t('ix.intro')}</p>
      <ul className="mb-5 flex flex-col gap-3">
        {warnings.map((w) => (
          <li key={w.id}>
            <InteractionWarning
              severity={w.severity}
              pair={w.pairLabel ?? ''}
              suffix={w.suffix ?? doctorSuffix(language)}
              source={w.source?.name}
            >
              {w.body ?? w.text}
            </InteractionWarning>
          </li>
        ))}
      </ul>
      <BigButton onClick={onClose}>{t('ix.ok')}</BigButton>
    </Sheet>
  );
}
