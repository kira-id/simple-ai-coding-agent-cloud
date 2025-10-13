import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { EnvConfig } from '../config/env.validation';
import { SupabaseUser } from '../auth/jwt.strategy';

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
    this.supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  }

  async getOrCreateUserProfile(user: SupabaseUser): Promise<UserProfile> {
    // Check if user profile exists in profiles table
    const { data: existingProfile, error: fetchError } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single();

    if (fetchError && fetchError.code !== 'PGRST116') {
      throw new Error(`Failed to fetch user profile: ${fetchError.message}`);
    }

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

    const { data: newProfile, error: insertError } = await this.supabase
      .from('profiles')
      .insert({
        id: user.id,
        credits: initialCredits,
      })
      .select()
      .single();

    if (insertError) {
      throw new Error(`Failed to create user profile: ${insertError.message}`);
    }

    return {
      ...newProfile,
      credits: newProfile.credits || initialCredits,
      openrouter_key: newProfile.openrouter_key || undefined,
    };
  }

  async deductCredits(userId: string, amount: number): Promise<number> {
    const { data, error } = await this.supabase.rpc('deduct_user_credits', {
      user_id: userId,
      amount: amount,
    });

    if (error) {
      throw new Error(`Failed to deduct credits: ${error.message}`);
    }

    return data; // Returns remaining credits
  }

  async addCredits(userId: string, amount: number): Promise<number> {
    const { data, error } = await this.supabase.rpc('add_user_credits', {
      user_id: userId,
      amount: amount,
    });

    if (error) {
      throw new Error(`Failed to add credits: ${error.message}`);
    }

    return data; // Returns new credit balance
  }

  async getUserCredits(userId: string): Promise<number> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('credits')
      .eq('id', userId)
      .single();

    if (error) {
      throw new Error(`Failed to get user credits: ${error.message}`);
    }

    return data.credits || 0;
  }

  async getUserProfile(userId: string): Promise<UserProfile> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      throw new Error(`Failed to get user profile: ${error.message}`);
    }

    return {
      ...data,
      credits: data.credits || 0,
      openrouter_key: data.openrouter_key || undefined,
    };
  }

  // Removed provisioned key methods - using single OpenRouter key proxy instead
}