import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { EnvConfig } from '../src/config/env.validation';

export interface CreditPackage {
  id: string;
  name: string;
  credits: number;
  price: number; // in cents
  currency: string;
  description?: string;
}

@Injectable()
export class CreditsService {
  private supabase: SupabaseClient;
  private creditPackages: CreditPackage[] = [
    {
      id: 'basic',
      name: 'Basic Pack',
      credits: 1000,
      price: 500, // $5.00
      currency: 'USD',
      description: '1000 credits for getting started'
    },
    {
      id: 'standard',
      name: 'Standard Pack',
      credits: 5000,
      price: 2000, // $20.00
      currency: 'USD',
      description: '5000 credits for regular users'
    },
    {
      id: 'premium',
      name: 'Premium Pack',
      credits: 10000,
      price: 3500, // $35.00
      currency: 'USD',
      description: '10000 credits for power users'
    }
  ];

  constructor(private configService: ConfigService) {
    const env = this.configService.get<EnvConfig>('app')!;
    this.supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY);
  }

  getAvailablePackages(): CreditPackage[] {
    return this.creditPackages;
  }

  async purchaseCredits(
    userId: string,
    packageId: string,
    paymentMethodId?: string
  ): Promise<{ success: boolean; creditsAdded: number; newBalance: number }> {
    const packageInfo = this.creditPackages.find(pkg => pkg.id === packageId);
    if (!packageInfo) {
      throw new Error('Invalid package ID');
    }

    // In a real implementation, you would integrate with a payment provider here
    // For now, we'll simulate a successful payment

    // Add credits to user account
    const newBalance = await this.addCredits(userId, packageInfo.credits);

    // Log the purchase
    await this.supabase
      .from('credit_transactions')
      .insert({
        user_id: userId,
        amount: packageInfo.credits,
        transaction_type: 'purchase',
        description: `Purchased ${packageInfo.name}`,
        external_transaction_id: paymentMethodId || `simulated_${Date.now()}`
      });

    return {
      success: true,
      creditsAdded: packageInfo.credits,
      newBalance
    };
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
    const { data, error } = await this.supabase
      .from('credit_transactions')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      throw new Error(`Failed to get credit history: ${error.message}`);
    }

    return data;
  }

  async getUsageStats(userId: string, days: number = 30): Promise<{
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

    const totalTokens = data.reduce((sum, log) => sum + (log.total_tokens || 0), 0);
    const totalCost = data.reduce((sum, log) => sum + (log.cost_cents || 0), 0);
    const creditsUsed = data.reduce((sum, log) => sum + (log.credits_deducted || 0), 0);

    return {
      totalTokens,
      totalCost,
      creditsUsed,
      periodStart: periodStart.toISOString(),
      periodEnd: new Date().toISOString()
    };
  }
}