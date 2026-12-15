import { useEffect, useState } from 'react';
import { isVoiceAvailable, listen } from '../../native/voice.js';
import { useUi } from '../../store/ui.js';
import { useT } from '../../i18n/index.js';
import { Icon } from '../../components/Icon.jsx';

/**
 * Big haldi mic: listens once and hands the transcript to onText (the text box stays editable).
 * Hidden when speech recognition is unavailable; the keyboard mic still works.
 * @param {{ onText: (s: string) => void, disabled?: boolean }} props
 */
export function MicButton({ onText, disabled }) {
  const t = useT();
  const language = useUi((s) => s.language);
  const toast = useUi((s) => s.toast);
  const [available, setAvailable] = useState(false);
  const [listening, setListening] = useState(false);

  useEffect(() => {
    isVoiceAvailable().then(setAvailable);
  }, []);
  if (!available) return null;

  async function start() {
    setListening(true);
    try {
      onText(await listen({ locale: language }));
    } catch (e) {
      toast(e.message === 'NO_PERMISSION' ? t('voice.noPermission') : t('voice.noMatch'), 'error');
    }
    setListening(false);
  }

  return (
    <div className="flex flex-col items-center gap-2 py-2">
      <button
        type="button"
        onClick={start}
        disabled={disabled || listening}
        aria-label={listening ? t('voice.listening') : t('voice.tap')}
        className={`ms-fab !size-[calc(112*var(--u))] !rounded-full !p-0 disabled:opacity-80 ${listening ? 'is-listening animate-pulse' : ''}`}
      >
        <Icon name="mic" size={56} />
      </button>
      <span className="text-body-lg font-semibold">
        {listening ? t('voice.listening') : t('voice.tap')}
      </span>
    </div>
  );
}
