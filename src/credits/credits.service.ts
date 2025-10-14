import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { EnvConfig } from '../config/env.validation';


@Injectable()
export class CreditsService {
  private supabase: SupabaseClient;

  constructor(private configService: ConfigService) {
    const env = this.configService.get<EnvConfig>('app')!;
    this.supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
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

  async getCreditHistory(userId: string, limit: number = 50): Promise<any[]> {
    const { data } = await this.supabase
      .from('credit_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    return data || [];
  }
  async deductCredits(
    userId: string,
    amount: number,
  ): Promise<{ success: boolean; creditsDeducted: number; newBalance: number }> {
    if (amount <= 0) {
      throw new Error('Credits to deduct must be a positive number');
    }

    try {
      // Check current balance
      const currentBalance = await this.getUserCredits(userId);
      if (currentBalance < amount) {
        throw new Error('Insufficient credits');
      }

      // Deduct credits using the stored procedure
      const { data, error } = await this.supabase.rpc('deduct_user_credits', {
        user_id: userId,
        amount: amount,
      });

      if (error) {
        throw new Error(`Failed to deduct credits: ${error.message}`);
      }

      // Log the deduction
      await this.supabase.from('credit_transactions').insert({
        user_id: userId,
        amount: -amount, // Negative for deduction
        transaction_type: 'deduction',
        description: `Deducted ${amount} credits`,
        external_transaction_id: `deduction_${Date.now()}`,
      });

      return {
        success: true,
        creditsDeducted: amount,
        newBalance: data,
      };
    } catch (error) {
      console.error('Failed to deduct credits:', error);
      return {
        success: false,
        creditsDeducted: 0,
        newBalance: 0,
      };
    }
  }

  async getUserCredits(userId: string): Promise<number> {
    const { data, error } = await this.supabase
      .from('user_credits')
      .select('credits')
      .eq('user_id', userId)
      .single();

    if (error || !data) {
      // If no credits record exists, return 0
      return 0;
    }

    return data.credits || 0;
  }

  async getUsageStats(
    userId: string,
    days: number = 30,
  ): Promise<{
    totalTokens: number;
    totalCost: number;
    creditsUsed: number;
    periodStart: string;
    periodEnd: string;
  }> {
    const periodStart = new Date();
    periodStart.setDate(periodStart.getDate() - days);

    const { data, error } = await this.supabase
      .from('usage_logs')
      .select('total_tokens, cost_cents, credits_deducted')
      .eq('user_id', userId)
      .gte('created_at', periodStart.toISOString())
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to get usage stats: ${error.message}`);
    }

    const totalTokens = data.reduce(
      (sum, log) => sum + (log.total_tokens || 0),
      0,
    );
    const totalCost = data.reduce((sum, log) => sum + (log.cost_cents || 0), 0);
    const creditsUsed = data.reduce(
      (sum, log) => sum + (log.credits_deducted || 0),
      0,
    );

    return {
      totalTokens,
      totalCost,
      creditsUsed,
      periodStart: periodStart.toISOString(),
      periodEnd: new Date().toISOString(),
    };
  }
}
