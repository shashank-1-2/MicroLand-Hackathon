import { Component } from 'react';
import { t } from '../i18n/index.js';

/** Top-level crash fallback with a Reload button. */
export class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error) {
    console.error('UI crash', error);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 p-4 text-center">
        <h1 className="text-title-lg font-bold">{t('crash.title')}</h1>
        <p className="text-body-lg text-ink-muted">{t('crash.text')}</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="ms-btn ms-btn--filled ms-btn--lg ms-btn--block"
        >
          {t('common.reload')}
        </button>
      </main>
    );
  }
}
