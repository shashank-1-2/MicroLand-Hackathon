import { useT } from '../../i18n/index.js';
import { Icon } from '../../components/Icon.jsx';

/** Login/signup frame: wordmark (Baloo 2 in ink, DESIGN.md §11), title, content column. */
export function AuthShell({ title, subtitle, children }) {
  const t = useT();
  return (
    <main className="safe-top mx-auto flex min-h-dvh w-full max-w-[calc(480*var(--u))] flex-col justify-center gap-5 px-4 pt-8 pb-[calc(var(--space-6)+env(safe-area-inset-bottom))]">
      <div className="flex items-center gap-3">
        <span className="flex size-14 items-center justify-center rounded-lg bg-haldi text-on-haldi">
          <Icon name="pill" size={32} />
        </span>
        <div>
          <p className="font-display text-headline font-bold leading-none">{t('app.name')}</p>
          <p className="text-ink-muted">{t('app.tagline')}</p>
        </div>
      </div>
      <div>
        <h1 className="text-title-lg font-bold">{title}</h1>
        {subtitle && <p className="mt-1 text-body-lg text-ink-muted">{subtitle}</p>}
      </div>
      {children}
    </main>
  );
}
