import { Injectable, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { EnvConfig } from '../config/env.validation';
import { SupabaseUser } from '../auth/jwt.strategy';

export interface ChatCompletionRequest {
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  model?: string;
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
}

export interface UsageStats {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  cost?: number;
}

export interface ChatCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message?: {
      role: string;
      content: string;
    };
    delta?: {
      role?: string;
      content?: string;
    };
    finish_reason: string | null;
  }>;
  usage?: UsageStats;
}

@Injectable()
export class ChatService {
  constructor(
    private configService: ConfigService,
    private usersService: UsersService,
  ) {}

  async createChatCompletion(
    user: SupabaseUser,
    request: ChatCompletionRequest,
  ): Promise<ChatCompletionResponse | ReadableStream> {
    const env = this.configService.get<EnvConfig>('app')!;

    // Check user credits
    const userCredits = await this.usersService.getUserCredits(user.id);
    if (userCredits <= 0) {
      throw new BadRequestException('Insufficient credits');
    }

    // Prepare OpenRouter request
    const openRouterRequest = {
      model: request.model || 'openai/gpt-4o',
      messages: request.messages,
      stream: request.stream || false,
      usage: { include: true },
      user: user.id, // For per-user analytics
      provider: {
        zdr: true, // Zero data retention
        require_parameters: true,
      },
      ...(request.temperature && { temperature: request.temperature }),
      ...(request.max_tokens && { max_tokens: request.max_tokens }),
    };

    try {
      const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${env.OPENROUTER_API_KEY}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://kira-cloud.example.com', // Replace with your domain
          'X-Title': 'Kira Cloud API',
        },
        body: JSON.stringify(openRouterRequest),
      });

      if (!response.ok) {
        throw new InternalServerErrorException(`OpenRouter API error: ${response.statusText}`);
      }

      if (request.stream) {
        return this.handleStreamingResponse(user.id, response);
      } else {
        return this.handleNonStreamingResponse(user.id, response);
      }
    } catch (error) {
      console.error('OpenRouter API error:', error);
      throw new InternalServerErrorException('Failed to process chat completion');
    }
  }

  private async handleStreamingResponse(userId: string, response: Response): Promise<ReadableStream> {
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let totalPromptTokens = 0;
    let totalCompletionTokens = 0;

    if (!reader) {
      throw new InternalServerErrorException('No response body');
    }

    const stream = new ReadableStream({
      async start(controller) {
        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
              if (line.startsWith('data: ')) {
                const data = line.slice(6);
                if (data === '[DONE]') {
                  // Process final usage stats
                  if (totalPromptTokens > 0 || totalCompletionTokens > 0) {
                    await this.processUsageAndDeductCredits(userId, {
                      prompt_tokens: totalPromptTokens,
                      completion_tokens: totalCompletionTokens,
                      total_tokens: totalPromptTokens + totalCompletionTokens,
                    });
                  }
                  controller.enqueue(`data: ${data}\n\n`);
                  break;
                }

                try {
                  const parsed = JSON.parse(data);
                  if (parsed.usage) {
                    totalPromptTokens = parsed.usage.prompt_tokens || 0;
                    totalCompletionTokens = parsed.usage.completion_tokens || 0;
                  }
                  controller.enqueue(`data: ${data}\n\n`);
                } catch (e) {
                  controller.enqueue(`${line}\n`);
                }
              }
            }
          }
          controller.close();
        } catch (error) {
          controller.error(error);
        }
      },
    });

    return stream;
  }

  private async handleNonStreamingResponse(userId: string, response: Response): Promise<ChatCompletionResponse> {
    const data: ChatCompletionResponse = await response.json();

    if (data.usage) {
      await this.processUsageAndDeductCredits(userId, data.usage);
    }

    return data;
  }

  private async processUsageAndDeductCredits(userId: string, usage: UsageStats): Promise<void> {
    const env = this.configService.get<EnvConfig>('app')!;

    // Calculate credits to deduct
    // Assuming 1 credit per 1000 tokens + platform hourly rate (simplified)
    const tokenCredits = Math.ceil(usage.total_tokens / 1000);
    const platformCredits = env.PLATFORM_HOURLY_RATE; // Simplified hourly deduction
    const totalCredits = tokenCredits + platformCredits;

    try {
      await this.usersService.deductCredits(userId, totalCredits);
    } catch (error) {
      console.error('Failed to deduct credits:', error);
      // In a production system, you might want to handle this differently
      // For now, we'll log the error but not fail the request
    }
  }
}