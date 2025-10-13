import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().transform(Number).default('3000'),

  // Supabase
  SUPABASE_URL: z.string(),
  SUPABASE_ANON_KEY: z.string(),
  SUPABASE_SERVICE_ROLE_KEY: z.string(),
  JWT_SECRET: z.string(),

  // OpenRouter
  OPENROUTER_API_KEY: z.string(),

  // Credits
  INITIAL_CREDITS: z.string().transform(Number).default('100'),
  PLATFORM_HOURLY_RATE: z.string().transform(Number).default('1'),

  // Database
  DATABASE_URL: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;