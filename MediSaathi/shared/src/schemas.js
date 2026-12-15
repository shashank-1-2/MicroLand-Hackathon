import { z } from 'zod';
import { FORMS, FREQUENCIES, HEALTH_RECORD_TYPES, MEAL_RELATIONS, MED_COLORS, ROLES, SEVERITY } from './constants.js';

export const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');
export const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use yyyy-MM-dd');

export const medicationSchema = z.object({
  brandName: z.string().trim().min(1).max(60),
  generics: z.array(z.string().trim().min(1)).min(1),
  strength: z.string().trim().max(30).default(''),
  form: z.enum(FORMS).default('tablet'),
  dosePerIntake: z.number().positive().max(20).default(1),
  frequency: z.enum(FREQUENCIES),
  mealRelation: z.enum(MEAL_RELATIONS).default('any'),
  preferredSlot: z.enum(['morning', 'night']).optional(),
  times: z.array(hhmm).min(1).max(8),
  startDate: dateStr,
  endDate: dateStr.nullable().default(null),
  stockCount: z.number().int().min(0).max(10000).default(0),
  refillThreshold: z.number().int().min(0).max(1000).default(5),
  color: z.enum(MED_COLORS).default('blue'),
  notes: z.string().max(200).default(''),
  active: z.boolean().default(true),
});

export const goalSchema = z.object({
  goal: z.string().trim().min(3).max(500),
  locale: z.enum(['en', 'hi']).default('en'),
});

const proposalMedSchema = z.object({
  brand: z.string().trim().min(1).max(60),
  generics: z.array(z.string().trim().min(1)).min(1),
  strength: z.string().max(30).default(''),
  form: z.enum(FORMS).default('tablet'),
  dosePerIntake: z.number().positive().max(20).default(1),
  frequency: z.enum(FREQUENCIES),
  mealRelation: z.enum(MEAL_RELATIONS).default('any'),
  times: z.array(hhmm).max(8).default([]),
  stockCount: z.number().int().min(0).optional(),
  refillThreshold: z.number().int().min(0).optional(),
});

export const warningSchema = z.object({
  text: z.string().min(1).max(500),
  severity: z.enum(SEVERITY),
  pair: z.tuple([z.string(), z.string()]).optional(),
  source: z.string().max(100),
});

export const proposalSchema = z.object({
  kind: z.enum(['schedule', 'answer']),
  summary: z.string().max(400),
  medications: z.array(proposalMedSchema).max(10).default([]),
  reminders: z.object({ count: z.number().int().min(0), description: z.string().max(300) }),
  warnings: z.array(warningSchema).max(20).default([]),
  precautions: z.array(z.string().max(200)).max(10).default([]),
  reasons: z.array(z.object({ item: z.string().max(100), why: z.string().max(400) })).max(20).default([]),
  answer: z.string().max(1000).optional(),
});

export const interactionsRequestSchema = z.object({
  generics: z.array(z.string().trim().min(1).max(60)).min(2).max(20),
});

export const drugSearchQuerySchema = z.object({
  q: z.string().trim().min(2).max(40),
  limit: z.coerce.number().int().min(1).max(20).default(8),
});

export const linkCodeSchema = z.object({ code: z.string().regex(/^\d{6}$/, '6 digits') });

export const mealTimesSchema = z.object({
  wake: hhmm,
  breakfast: hhmm,
  lunch: hhmm,
  dinner: hhmm,
  bed: hhmm,
});

/** Fields the user types at signup / edits on Profile. */
export const profileFieldsSchema = z.object({
  name: z.string().trim().min(1, 'Please enter your name').max(60),
  age: z.coerce.number().int().min(1, 'Enter a valid age').max(120, 'Enter a valid age'),
  role: z.enum(ROLES),
});

/** A medical-history entry (users/{uid}/healthRecords/{id}), as typed by the patient. */
export const healthRecordSchema = z.object({
  type: z.enum(HEALTH_RECORD_TYPES),
  title: z.string().trim().min(1, 'Please enter a title').max(80),
  date: dateStr,
  details: z.string().trim().max(500).default(''),
});
