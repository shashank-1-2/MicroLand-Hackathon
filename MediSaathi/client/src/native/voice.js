import { SpeechRecognition } from '@capacitor-community/speech-recognition';
import { isNative } from '../lib/platform.js';
import { t } from '../i18n/index.js';

const WebSR =
  typeof window !== 'undefined'
    ? window.SpeechRecognition || window.webkitSpeechRecognition
    : undefined;
const langOf = (locale) => (locale === 'hi' ? 'hi-IN' : 'en-IN'); // hardcoded: getSupportedLanguages() fails on Android 13+

/** Whether a mic button should be shown at all. */
export async function isVoiceAvailable() {
  if (!isNative) return !!WebSR;
  try {
    return (await SpeechRecognition.available()).available;
  } catch {
    return false;
  }
}

/**
 * Listen once and return the transcript (PLAN §8.5). Throws Error('NO_PERMISSION' | 'NO_MATCH' | 'UNAVAILABLE').
 * @param {{ locale: 'en'|'hi' }} opts
 * @returns {Promise<string>}
 */
export async function listen({ locale }) {
  if (isNative) {
    const perm = await SpeechRecognition.requestPermissions();
    if (perm.speechRecognition !== 'granted') throw new Error('NO_PERMISSION');
    // popup + no partial results is the reliable combination on Android.
    const { matches } = await SpeechRecognition.start({
      language: langOf(locale),
      maxResults: 1,
      prompt: t('voice.prompt'),
      partialResults: false,
      popup: true,
    });
    if (!matches?.[0]) throw new Error('NO_MATCH');
    return matches[0];
  }
  if (!WebSR) throw new Error('UNAVAILABLE');
  return new Promise((resolve, reject) => {
    const rec = new WebSR();
    rec.lang = langOf(locale);
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    let done = false;
    rec.onresult = (e) => {
      done = true;
      resolve(e.results[0][0].transcript);
    };
    rec.onerror = (e) => {
      done = true;
      reject(new Error(e.error === 'not-allowed' ? 'NO_PERMISSION' : 'NO_MATCH'));
    };
    rec.onend = () => !done && reject(new Error('NO_MATCH'));
    rec.start();
  });
}
