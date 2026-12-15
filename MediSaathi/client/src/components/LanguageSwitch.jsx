import { Languages } from 'lucide-react';
import { useUi } from '../store/ui.js';
import { useT } from '../i18n/index.js';
import { Segmented } from './Segmented.jsx';

/** English / हिंदी switch. Each option is labelled in its own language. @param {{ onChange?: (lang: 'en'|'hi') => void }} props */
export function LanguageSwitch({ onChange }) {
  const t = useT();
  const language = useUi((s) => s.language);
  const setLanguage = useUi((s) => s.setLanguage);
  return (
    <Segmented
      label={
        <span className="inline-flex items-center gap-2">
          <Languages className="size-6" aria-hidden="true" />
          {t('lang.label')}
        </span>
      }
      value={language}
      options={[
        { value: 'en', label: 'English' },
        { value: 'hi', label: 'हिंदी' },
      ]}
      onChange={(v) => {
        setLanguage(v);
        onChange?.(v);
      }}
    />
  );
}
