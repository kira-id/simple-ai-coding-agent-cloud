-- Migration: Remove openrouter_key and phone from profiles table, drop user_graph_state and user_threads tables, rename thread_id to project_id in usage_logs
-- Date: 2025-10-14

-- Remove openrouter_key and phone columns from profiles table
ALTER TABLE public.profiles
DROP COLUMN IF EXISTS openrouter_key,
DROP COLUMN IF EXISTS phone;

-- Drop user_graph_state table if it exists
DROP TABLE IF EXISTS public.user_graph_state;

-- Drop user_threads table if it exists
DROP TABLE IF EXISTS public.user_threads;

-- Rename thread_id to project_id in usage_logs table (conditional)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'usage_logs' AND column_name = 'thread_id') THEN
    ALTER TABLE public.usage_logs RENAME COLUMN thread_id TO project_id;
  END IF;
END $$;

-- Update the log_usage function to use project_id instead of thread_id
-- First drop the existing function, then recreate with new signature
DROP FUNCTION IF EXISTS public.log_usage(uuid, text, integer, integer, integer, text);
DROP FUNCTION IF EXISTS public.log_usage(uuid, text, integer, integer, text);

CREATE OR REPLACE FUNCTION public.log_usage(
  user_id UUID,
  model_name TEXT,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  cost_cents INTEGER DEFAULT NULL,
  project_id TEXT DEFAULT NULL
)
RETURNS VOID AS $$
DECLARE
  total_tokens INTEGER := prompt_tokens + completion_tokens;
BEGIN
  INSERT INTO public.usage_logs (user_id, model, prompt_tokens, completion_tokens, total_tokens, cost_cents, credits_deducted, project_id)
  VALUES (user_id, model_name, prompt_tokens, completion_tokens, total_tokens, cost_cents, 0, project_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;