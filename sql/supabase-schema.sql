-- Supabase Database Schema for Kira Cloud API Server
-- This file contains the SQL schema for user profiles, credits, and usage tracking

-- Enable Row Level Security
ALTER DEFAULT PRIVILEGES REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;

-- Create user_profiles table
CREATE TABLE IF NOT EXISTS user_profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  credits INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  last_active_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- Enable RLS on user_profiles
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Create policy for user_profiles
CREATE POLICY "Users can view their own profile" ON user_profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update their own profile" ON user_profiles
  FOR UPDATE USING (auth.uid() = id);

-- Create usage_logs table for tracking API usage
CREATE TABLE IF NOT EXISTS usage_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  model TEXT NOT NULL,
  prompt_tokens INTEGER NOT NULL DEFAULT 0,
  completion_tokens INTEGER NOT NULL DEFAULT 0,
  total_tokens INTEGER NOT NULL DEFAULT 0,
  cost_cents INTEGER, -- Cost in cents (optional, for tracking)
  credits_deducted INTEGER NOT NULL DEFAULT 0,
  project_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on usage_logs
ALTER TABLE usage_logs ENABLE ROW LEVEL SECURITY;

-- Create policy for usage_logs
CREATE POLICY "Users can view their own usage logs" ON usage_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Create credit_transactions table for tracking credit purchases/additions
CREATE TABLE IF NOT EXISTS credit_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES user_profiles(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL, -- Positive for additions, negative for deductions
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('purchase', 'bonus', 'deduction', 'refund')),
  description TEXT,
  external_transaction_id TEXT, -- For payment provider reference
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable RLS on credit_transactions
ALTER TABLE credit_transactions ENABLE ROW LEVEL SECURITY;

-- Create policy for credit_transactions
CREATE POLICY "Users can view their own credit transactions" ON credit_transactions
  FOR SELECT USING (auth.uid() = user_id);

-- Create function to deduct user credits
CREATE OR REPLACE FUNCTION deduct_user_credits(user_id UUID, amount INTEGER)
RETURNS INTEGER AS $$
DECLARE
  current_credits INTEGER;
  new_credits INTEGER;
BEGIN
  -- Get current credits
  SELECT credits INTO current_credits
  FROM user_profiles
  WHERE id = user_id;

  -- Check if user has enough credits
  IF current_credits < amount THEN
    RAISE EXCEPTION 'Insufficient credits: has %, needs %', current_credits, amount;
  END IF;

  -- Deduct credits
  new_credits := current_credits - amount;

  UPDATE user_profiles
  SET credits = new_credits, last_active_at = NOW()
  WHERE id = user_id;

  -- Log the transaction
  INSERT INTO credit_transactions (user_id, amount, transaction_type, description)
  VALUES (user_id, -amount, 'deduction', 'API usage deduction');

  RETURN new_credits;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to add user credits
CREATE OR REPLACE FUNCTION add_user_credits(user_id UUID, amount INTEGER)
RETURNS INTEGER AS $$
DECLARE
  new_credits INTEGER;
BEGIN
  -- Update credits
  UPDATE user_profiles
  SET credits = credits + amount, last_active_at = NOW()
  WHERE id = user_id
  RETURNING credits INTO new_credits;

  -- Log the transaction
  INSERT INTO credit_transactions (user_id, amount, transaction_type, description)
  VALUES (user_id, amount, 'purchase', 'Credit purchase/addition');

  RETURN new_credits;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to get or create user profile
CREATE OR REPLACE FUNCTION get_or_create_user_profile(user_id UUID, user_email TEXT DEFAULT NULL)
RETURNS user_profiles AS $$
DECLARE
  profile user_profiles;
  email_to_use TEXT;
BEGIN
  -- Get email from auth.users if not provided
  IF user_email IS NULL THEN
    SELECT email INTO email_to_use FROM auth.users WHERE id = user_id;
  ELSE
    email_to_use := user_email;
  END IF;

  -- Try to get existing profile
  SELECT * INTO profile FROM user_profiles WHERE id = user_id;

  -- Create profile if it doesn't exist
  IF profile.id IS NULL THEN
    INSERT INTO user_profiles (id, email, credits)
    VALUES (user_id, email_to_use, 100) -- Default 100 credits
    RETURNING * INTO profile;
  ELSE
    -- Update last active
    UPDATE user_profiles SET last_active_at = NOW() WHERE id = user_id;
  END IF;

  RETURN profile;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_usage_logs_user_id ON usage_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_usage_logs_created_at ON usage_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_user_id ON credit_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_transactions_created_at ON credit_transactions(created_at);

-- Create function to log usage (called by the API server)
CREATE OR REPLACE FUNCTION log_usage(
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
  INSERT INTO usage_logs (user_id, model, prompt_tokens, completion_tokens, total_tokens, cost_cents, project_id)
  VALUES (user_id, model_name, prompt_tokens, completion_tokens, total_tokens, cost_cents, project_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;