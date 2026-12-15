import { useUi } from '../store/ui.js';
import { useT } from '../i18n/index.js';
import { Banner } from './Banner.jsx';

export function OfflineBanner() {
  const online = useUi((s) => s.online);
  const t = useT();
  if (online) return null;
  return (
    <div className="mx-auto w-full max-w-[var(--content-max)] px-4 pt-2">
      <Banner tone="offline">{t('offline.banner')}</Banner>
    </div>
  );
}
