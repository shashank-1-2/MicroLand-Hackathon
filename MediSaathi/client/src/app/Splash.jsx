import { Spinner } from '../components/Spinner.jsx';
import { useT } from '../i18n/index.js';
import { Icon } from '../components/Icon.jsx';

export function Splash({ labelKey = 'splash.opening' }) {
  const t = useT();
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4">
      <div className="flex flex-col items-center gap-3">
        <span className="flex size-20 items-center justify-center rounded-lg bg-haldi text-on-haldi">
          <Icon name="pill" size={44} />
        </span>
        <span className="font-display text-headline font-bold">{t('app.name')}</span>
      </div>
      <Spinner label={t(labelKey)} />
    </main>
  );
}
