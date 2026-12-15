import { FlaskConical, HeartPulse, ShieldAlert, Stethoscope, StickyNote } from 'lucide-react';

/** Icon per health record type (always shown with the type word, never alone). */
export const RECORD_ICONS = {
  condition: HeartPulse,
  allergy: ShieldAlert,
  visit: Stethoscope,
  test: FlaskConical,
  note: StickyNote,
};
