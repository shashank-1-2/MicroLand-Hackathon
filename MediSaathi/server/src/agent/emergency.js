// Emergency pre-check (PLAN §10.5 #7): runs before the LLM; a match never reaches the model.
const PATTERNS = [
  /over\s*-?dose/i,
  /took\s+(a\s+)?double/i,
  /took\s+(too\s+many|extra)\b/i,
  /chest\s+pain/i,
  /can'?t\s+breathe|cannot\s+breathe|difficulty\s+breathing|short(ness)?\s+of\s+breath/i,
  /faint(ed|ing)?\b|passed\s+out|unconscious/i,
  /seizure|fits\b/i,
  /suicid|kill\s+myself/i,
  /बेहोश/,
  /सीने\s*में\s*दर्द|छाती\s*में\s*दर्द/,
  /साँस\s*(नहीं|लेने\s*में)|सांस\s*(नहीं|लेने\s*में)/,
  /दो\s*बार\s*(दवा|गोली)\s*ले\s*ली|ज़्यादा\s*(दवा|गोली)|ज्यादा\s*(दवा|गोली)/,
];

/** @param {string} text */
export const isEmergency = (text) => PATTERNS.some((re) => re.test(text));

const MSG = {
  en: 'This sounds like an emergency. Please call 108 or your doctor right now. If you can, ask someone nearby to help you.',
  hi: 'यह आपातकाल लगता है। अभी 108 या अपने डॉक्टर को फ़ोन करें। हो सके तो पास के किसी व्यक्ति से मदद माँगें।',
};

/** @param {'en'|'hi'} locale */
export const emergencyResponse = (locale = 'en') => ({ emergency: true, message: MSG[locale] ?? MSG.en, call: '108' });
