import { z } from 'zod';

const csv = z
  .string()
  .default('')
  .transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean));

const envSchema = z.object({
  PORT: z.coerce.number().int().default(8080),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  GEMINI_API_KEY: z.string().optional(),
  GEMINI_MODEL: z.string().default('gemini-2.5-flash'),
  GEMINI_FALLBACK_MODEL: z.string().default('gemini-3.5-flash'),
  GEMINI_REASONING: z.enum(['none', 'low', 'medium', 'high']).default('low'),
  FIREBASE_PROJECT_ID: z.string().optional(),
  GOOGLE_APPLICATION_CREDENTIALS: z.string().optional(),
  JOBS_SECRET: z.string().min(16).default('dev-only-jobs-secret-change-me'),
  CORS_ORIGINS: csv.default(
    'http://localhost:5173,https://localhost,capacitor://localhost,http://localhost'
  ),
  MISSED_GRACE_MINUTES: z.coerce.number().int().min(1).default(30),
  MISSED_CHECK_INTERVAL_SEC: z.coerce.number().int().min(0).default(60),
  LOG_AGENT_DEBUG: z
    .string()
    .default('false')
    .transform((v) => v === 'true'),
});

/** Parse env once; fail fast on bad values. */
export function loadEnv(source = process.env) {
  const r = envSchema.safeParse(source);
  if (!r.success) {
    console.error('Invalid environment:', r.error.flatten().fieldErrors);
    throw new Error('Invalid environment');
  }
  return r.data;
}

export const env = loadEnv();
