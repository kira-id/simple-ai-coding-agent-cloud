import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { InsufficientCreditsException } from '../common/exceptions/insufficient-credits.exception';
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
  project_id?: string;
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
      throw new InsufficientCreditsException(1, userCredits);
    }

    // Use single OpenRouter key (server-side proxy)
    const openRouterRequest = {
      model: request.model || 'openai/gpt-4o',
      messages: request.messages,
      temperature: request.temperature || 0.7,
      max_tokens: request.max_tokens || 1000,
      stream: false, // Simple implementation without streaming
      user: String(user.id), // Track per user
    };

    try {
      const response = await fetch(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://kira.id',
            'X-Title': 'Kira Cloud Codex',
          },
          body: JSON.stringify(openRouterRequest),
        },
      );

      if (!response.ok) {
        const errorText = await response.text();
        throw new BadRequestException(
          `OpenRouter API error: ${response.status} - ${errorText}`,
        );
      }

      const data = await response.json();

      // Calculate credits to deduct based on actual OpenRouter cost
      if (data.id) {
        try {
          const generationResponse = await fetch(
            `https://openrouter.ai/api/v1/generation/${data.id}`,
            {
              headers: {
                Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json',
              },
            },
          );

          if (generationResponse.ok) {
            const generationData = await generationResponse.json();
            if (generationData.total_cost) {
              // Convert dollars to cents (multiply by 100)
              const costInCents = Math.ceil(generationData.total_cost * 100);
              await this.usersService.deductCredits(user.id, costInCents);
              console.log(`Deducted ${costInCents} cents (${generationData.total_cost}$) for completion ${data.id}`);
            }
          } else {
            console.error('Failed to fetch generation cost:', generationResponse.statusText);
          }
        } catch (error) {
          console.error('Failed to deduct credits based on cost:', error);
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
        models = models.filter(
          (model) =>
            model.id.toLowerCase().includes(searchLower) ||
            model.name.toLowerCase().includes(searchLower),
        );
      }

      // Limit to top 20 models for performance, sorted by popularity/relevance
      return models.slice(0, 20).map((model) => ({
        id: model.id,
        name: model.name,
        description: model.description,
        context_length: model.context_length,
        pricing: model.pricing,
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
        return defaultModels.filter(
          (model) =>
            model.id.toLowerCase().includes(searchLower) ||
            model.name.toLowerCase().includes(searchLower),
        );
      }

      return defaultModels;
    }
  }

}
