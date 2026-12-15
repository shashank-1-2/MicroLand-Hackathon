import { useT } from '../i18n/index.js';
import { TopAppBar } from './TopAppBar.jsx';

/** Temporary screen for routes not built yet. @param {{ titleKey: string }} props */
export function Placeholder({ titleKey }) {
  const t = useT();
  return (
    <div className="mx-auto max-w-[var(--content-max)] px-4">
      <TopAppBar title={t(titleKey)} back />
      <p className="text-body-lg text-ink-muted">{t('common.comingSoon')}</p>
    </div>
  );
}
