import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(3000),

  // Supabase
  SUPABASE_URL: z.string(),
  SUPABASE_ANON_KEY: z.string(),

  // OpenRouter Configuration (Kira Cloud uses OpenRouter as backend)
  OPENROUTER_API_KEY: z.string(),

  // Credits
  INITIAL_CREDITS: z.coerce.number().default(100),
  PLATFORM_HOURLY_RATE: z.coerce.number().default(1),

  // Database
  DATABASE_URL: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;