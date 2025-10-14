import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { EnvConfig } from '../config/env.validation';
import { SupabaseUser } from '../auth/types';

export interface UserProfile {
  id: string;
  username?: string;
  full_name?: string;
  avatar_url?: string;
  website?: string;
  phone?: string;
  credits: number;
  openrouter_key?: string;
  updated_at: string;
}

@Injectable()
export class UsersService {
  private supabase: SupabaseClient;

  constructor(private configService: ConfigService) {
    const env = this.configService.get<EnvConfig>('app')!;
    this.supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
  }

  async getOrCreateUserProfile(user: SupabaseUser): Promise<UserProfile> {
    // Check if user profile exists in profiles table
    const { data: existingProfile } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (existingProfile) {
      // Update last active timestamp
      await this.supabase
        .from('profiles')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', user.id);

      return {
        ...existingProfile,
        credits: existingProfile.credits || 0,
        openrouter_key: existingProfile.openrouter_key || undefined,
      };
    }

    // Create new profile with initial credits
    const env = this.configService.get<EnvConfig>('app')!;
    const initialCredits = env.INITIAL_CREDITS;

    const { data: newProfile } = await this.supabase
      .from('profiles')
      .insert({
        id: user.id,
        credits: initialCredits,
      })
      .select()
      .single();

    return {
      ...newProfile,
      credits: newProfile.credits || initialCredits,
      openrouter_key: newProfile.openrouter_key || undefined,
    };
  }

  async deductCredits(userId: string, amount: number): Promise<number> {
    // Ensure amount is a positive integer (representing cents)
    const centsAmount = Math.ceil(Math.abs(amount));

    const { data } = await this.supabase.rpc('deduct_user_credits', {
      user_id: userId,
      amount: centsAmount,
    });

    return data; // Returns remaining credits in cents
  }

  async addCredits(userId: string, amount: number): Promise<number> {
    // Ensure amount is a positive integer (representing cents)
    const centsAmount = Math.ceil(Math.abs(amount));

    const { data } = await this.supabase.rpc('add_user_credits', {
      user_id: userId,
      amount: centsAmount,
    });

    return data; // Returns new credit balance in cents
  }

  async getUserCredits(userId: string): Promise<number> {
    const { data } = await this.supabase
      .from('profiles')
      .select('credits')
      .eq('id', userId)
      .single();

    return data?.credits || 0;
  }

  async getUserProfile(userId: string): Promise<UserProfile> {
    const { data } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    return {
      ...data,
      credits: data.credits || 0,
      openrouter_key: data.openrouter_key || undefined,
    };
  }

  // Removed provisioned key methods - using single OpenRouter key proxy instead
}
