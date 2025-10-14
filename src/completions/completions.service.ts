import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { EnvConfig } from '../config/env.validation';
import { SupabaseUser } from '../auth/types';

export interface CompletionRequest {
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  model?: string;
  temperature?: number;
  max_tokens?: number;
  thread_id?: string;
}

@Injectable()
export class CompletionsService {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {}

  async createCompletion(
    user: SupabaseUser,
    request: CompletionRequest,
  ): Promise<any> {
    const env = this.configService.get<EnvConfig>('app')!;

    // Check user credits
    const userCredits = await this.usersService.getUserCredits(user.id);
    if (userCredits <= 0) {
      throw new BadRequestException('Insufficient credits');
    }

    // Use single OpenRouter key (server-side proxy)
    const openRouterRequest: any = {
      model: request.model || 'openai/gpt-4o',
      messages: request.messages,
      temperature: request.temperature || 0.7,
      max_tokens: request.max_tokens || 1000,
      stream: false, // Simple implementation without streaming
      user: String(user.id), // Track per user
    };

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://kira.id',
          'X-Title': 'Kira Cloud Codex',
        },
        body: JSON.stringify(openRouterRequest),
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new BadRequestException(`OpenRouter API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();

      // Calculate credits to deduct based on usage (only tokens, no platform deduction)
      if (data.usage) {
        const tokenCredits = Math.ceil((data.usage.total_tokens || 0) / 1000);

        if (tokenCredits > 0) {
          try {
            await this.usersService.deductCredits(user.id, tokenCredits);
          } catch (error) {
            console.error('Failed to deduct credits:', error);
          }
        }
      }

      return data;
    } catch (error) {
      console.error('Completion error:', error);
      throw error;
    }
  }

  async getModels(search?: string): Promise<any[]> {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch models: ${response.statusText}`);
      }

      const data = await response.json();
      let models = data.data || [];

      // Filter models if search parameter is provided
      if (search) {
        const searchLower = search.toLowerCase();
        models = models.filter((model: any) =>
          model.id.toLowerCase().includes(searchLower) ||
          model.name.toLowerCase().includes(searchLower)
        );
      }

      // Limit to top 20 models for performance, sorted by popularity/relevance
      return models.slice(0, 20).map((model: any) => ({
        id: model.id,
        name: model.name,
        description: model.description,
        context_length: model.context_length,
        pricing: model.pricing
      }));
    } catch (error) {
      console.error('Failed to fetch models:', error);
      // Return default models if API fails
      const defaultModels = [
        { id: 'openai/gpt-4o', name: 'GPT-4o' },
        { id: 'anthropic/claude-3-haiku', name: 'Claude 3 Haiku' },
        { id: 'meta-llama/llama-3.1-8b-instruct', name: 'Llama 3.1 8B' },
      ];

      if (search) {
        const searchLower = search.toLowerCase();
        return defaultModels.filter(model =>
          model.id.toLowerCase().includes(searchLower) ||
          model.name.toLowerCase().includes(searchLower)
        );
      }

      return defaultModels;
    }
  }

  async reportHourlyUsage(
    userId: string,
    hoursUsed: number,
  ): Promise<{ success: boolean; creditsDeducted: number }> {
    const env = this.configService.get<EnvConfig>('app')!;

    // Calculate credits to deduct based on hours used
    const creditsToDeduct = Math.ceil(hoursUsed * env.PLATFORM_HOURLY_RATE);

    if (creditsToDeduct <= 0) {
      return { success: true, creditsDeducted: 0 };
    }

    try {
      await this.usersService.deductCredits(userId, creditsToDeduct);
      return { success: true, creditsDeducted: creditsToDeduct };
    } catch (error) {
      console.error('Failed to deduct hourly usage credits:', error);
      return { success: false, creditsDeducted: 0 };
    }
  }
}