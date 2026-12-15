import { Siren } from 'lucide-react';
import { useT } from '../../i18n/index.js';
import { Icon } from '../../components/Icon.jsx';

/** Full-width emergency response (no LLM involved). The danger "Call 108" is the one action. */
export function EmergencyCard({ message }) {
  const t = useT();
  return (
    <section
      role="alert"
      className="flex flex-col gap-4 rounded-lg border-3 border-missed bg-missed-soft p-5 text-on-missed-soft"
    >
      <h2 className="flex items-center gap-2 text-title-lg font-bold">
        <Siren className="size-8" aria-hidden="true" />
        {t('assistant.emergencyTitle')}
      </h2>
      <p className="text-body-lg">{message}</p>
      <a href="tel:108" className="ms-btn ms-btn--danger ms-btn--xl ms-btn--block no-underline">
        <Icon name="phone" size={34} />
        <span>{t('assistant.call108')}</span>
      </a>
    </section>
  );
}
