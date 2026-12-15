import { Icon } from './Icon.jsx';
import { useT } from '../i18n/index.js';

const SEV_ICON = { major: 'octagon', moderate: 'alert', minor: 'info', unknown: 'info' };

/**
 * InteractionWarning (DESIGN.md §5): badge is icon + word; the doctor/pharmacist suffix always renders.
 * @param {{ severity: string, pair: string, children?: import('react').ReactNode, suffix: string, source?: string }} props
 */
export function InteractionWarning({ severity, pair, children, suffix, source }) {
  const t = useT();
  const sev = SEV_ICON[severity] ? severity : 'unknown';
  return (
    <div className={`ms-warn ms-warn--${sev}`}>
      <div className="ms-warn__head">
        <span className="ms-warn__sev">
          <Icon name={SEV_ICON[sev]} size={22} />
          {t(`severity.${sev}`)}
        </span>
        <span className="ms-warn__pair">{pair}</span>
      </div>
      {children && <p className="ms-warn__text">{children}</p>}
      <p className="ms-warn__suffix">{suffix}</p>
      {source && <p className="mt-1 text-label opacity-90">{t('ix.source', { name: source })}</p>}
    </div>
  );
}
