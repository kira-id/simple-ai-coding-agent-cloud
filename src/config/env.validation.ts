import { z } from 'zod';

export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().default(3000),

  // Supabase
  SUPABASE_URL: z.string().url('Invalid Supabase URL'),
  SUPABASE_ANON_KEY: z.string().min(1, 'Supabase anon key is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),

  // OpenRouter Configuration (Kira Cloud uses OpenRouter as backend)
  OPENROUTER_API_KEY: z.string().min(1, 'OpenRouter API key is required'),

  // Credits
  INITIAL_CREDITS: z.coerce.number().min(0).default(100),

  // JWT Configuration
  JWT_SECRET: z.string().min(32, 'JWT secret must be at least 32 characters').optional(),

  // Database
  DATABASE_URL: z.string().url().optional(),

  // Rate Limiting
  THROTTLE_TTL: z.coerce.number().min(1).default(60000), // 1 minute
  THROTTLE_LIMIT: z.coerce.number().min(1).default(100),
});

export type EnvConfig = z.infer<typeof envSchema>;
