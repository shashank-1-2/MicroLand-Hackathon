export const DEFAULT_MEAL_TIMES = {
  wake: '07:00',
  breakfast: '08:00',
  lunch: '13:00',
  dinner: '20:00',
  bed: '22:00',
};
/** Minutes relative to the meal anchor. Editable constants. */
export const MEAL_OFFSET_MIN = { before: -30, after: 15, any: 0 };
export const DOSE_STATUS = ['pending', 'taken', 'skipped', 'missed'];
export const SEVERITY = ['major', 'moderate', 'minor', 'unknown'];
export const SEVERITY_RANK = { major: 3, moderate: 2, minor: 1, unknown: 0 };
export const FREQUENCIES = ['once', 'twice', 'thrice', 'bedtime', 'custom'];
export const MEAL_RELATIONS = ['before', 'after', 'any'];
export const FORMS = ['tablet', 'capsule', 'syrup', 'injection', 'drops', 'inhaler', 'other'];
export const MED_COLORS = ['blue', 'green', 'orange', 'purple', 'pink', 'teal'];
export const ROLES = ['patient', 'caregiver'];
export const ALERT_TYPES = ['missed', 'refill', 'interaction'];
export const HEALTH_RECORD_TYPES = ['condition', 'allergy', 'visit', 'test', 'note'];
export const MISSED_GRACE_MINUTES = 30;
export const DOSE_WINDOW_DAYS = 7;
export const MAX_SCHEDULED_NOTIFICATIONS = 400;
export const TZ_DEFAULT = 'Asia/Kolkata';
export const UNDO_WINDOW_MINUTES = 5;
export const DOCTOR_SUFFIX = 'Please confirm with your doctor or pharmacist.';
export const DISCLAIMER =
  'MediSaathi helps you remember your medicines. It does not give medical advice. Always confirm any medicine decision with your doctor or pharmacist.';
export const DDINTER_SOURCE = 'DDInter 2.0 (CC BY-NC-SA 4.0)';
export const LANGUAGES = ['en', 'hi'];
export const DOCTOR_SUFFIX_HI = 'कृपया अपने डॉक्टर या फार्मासिस्ट से पुष्टि करें।';
export const DISCLAIMER_HI =
  'मेडीसाथी आपको दवाइयाँ याद दिलाने में मदद करता है। यह डॉक्टरी सलाह नहीं देता। दवा से जुड़ा कोई भी फ़ैसला हमेशा अपने डॉक्टर या फार्मासिस्ट से पूछकर ही लें।';
/** @param {'en'|'hi'} lang */
export const doctorSuffix = (lang) => (lang === 'hi' ? DOCTOR_SUFFIX_HI : DOCTOR_SUFFIX);
/** @param {'en'|'hi'} lang */
export const disclaimer = (lang) => (lang === 'hi' ? DISCLAIMER_HI : DISCLAIMER);
