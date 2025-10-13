-- Migration to add credits system to existing Supabase database
-- Run this in your Supabase SQL editor

-- Add credits column to existing profiles table
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS credits INTEGER DEFAULT 100,
ADD COLUMN IF NOT EXISTS openrouter_key TEXT,
ADD COLUMN IF NOT EXISTS created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL;

-- Create usage_logs table
CREATE TABLE IF NOT EXISTS public.usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  model TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  cost_cents INTEGER,
  credits_deducted INTEGER NOT NULL DEFAULT 0,
  thread_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create credit_transactions table
CREATE TABLE IF NOT EXISTS public.credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('purchase', 'bonus', 'deduction', 'refund')),
  description TEXT,
  external_transaction_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS
ALTER TABLE public.usage_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_transactions ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own usage logs" ON public.usage_logs
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can view their own credit transactions" ON public.credit_transactions
  FOR SELECT USING (auth.uid() = user_id);

-- Functions for credit management
CREATE OR REPLACE FUNCTION public.deduct_user_credits(user_id UUID, amount INTEGER)
RETURNS INTEGER AS $$
DECLARE
  current_credits INTEGER;
  new_credits INTEGER;
BEGIN
  -- Get current credits
  SELECT credits INTO current_credits FROM public.profiles WHERE id = user_id;

  -- Check if user has enough credits
  IF current_credits < amount THEN
    RAISE EXCEPTION 'Insufficient credits: has %, needs %', current_credits, amount;
  END IF;

  -- Deduct credits
  new_credits := current_credits - amount;
  UPDATE public.profiles SET credits = new_credits, updated_at = NOW() WHERE id = user_id;

  -- Log the transaction
  INSERT INTO public.credit_transactions (user_id, amount, transaction_type, description)
  VALUES (user_id, -amount, 'deduction', 'API usage deduction');

  RETURN new_credits;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.add_user_credits(user_id UUID, amount INTEGER)
RETURNS INTEGER AS $$
DECLARE
  new_credits INTEGER;
BEGIN
  -- Update credits
  UPDATE public.profiles
  SET credits = credits + amount, updated_at = NOW()
  WHERE id = user_id
  RETURNING credits INTO new_credits;

  -- Log the transaction
  INSERT INTO public.credit_transactions (user_id, amount, transaction_type, description)
  VALUES (user_id, amount, 'purchase', 'Credit purchase/addition');

  RETURN new_credits;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_usage_logs_user_id ON public.usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_logs_created_at ON public.usage_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON public.credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created_at ON public.credit_transactions(created_at);

-- Function to log usage
CREATE OR REPLACE FUNCTION public.log_usage(
  user_id UUID,
  model_name TEXT,
  prompt_tokens INTEGER,
  completion_tokens INTEGER,
  cost_cents INTEGER DEFAULT NULL,
  thread_id TEXT DEFAULT NULL
)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.usage_logs (user_id, model, prompt_tokens, completion_tokens, total_tokens, cost_cents, thread_id)
  VALUES (user_id, model_name, prompt_tokens, completion_tokens, prompt_tokens + completion_tokens, cost_cents, thread_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;