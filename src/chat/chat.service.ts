import {
  Injectable,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { InsufficientCreditsException } from '../common/exceptions/insufficient-credits.exception';
import { EnvConfig } from '../config/env.validation';
import { SupabaseUser } from '../auth/types';

export interface ChatCompletionRequest {
  model: string;
  messages: Array<{
    role: 'user' | 'assistant' | 'system' | 'developer' | 'tool' | 'function';
    content: string;
    name?: string;
    tool_calls?: Array<{
      id: string;
      type: string;
      function: {
        name: string;
        arguments: string;
      };
    }>;
    function_call?: {
      name: string;
      arguments: string;
    };
    tool_call_id?: string;
  }>;
  stream?: boolean;
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  n?: number;
  stop?: string | string[] | null;
  presence_penalty?: number;
  frequency_penalty?: number;
  logit_bias?: Record<string, number> | null;
  logprobs?: boolean;
  top_logprobs?: number;
  user?: string;
  seed?: number;
  tools?: Array<{
    type: 'function';
    function: {
      name: string;
      description?: string;
      parameters?: any;
    };
  }>;
  tool_choice?:
    | 'none'
    | 'auto'
    | 'required'
    | { type: 'function'; function: { name: string } };
  response_format?: {
    type: 'text' | 'json_object' | 'json_schema';
    json_schema?: any;
  } | null;
  service_tier?: 'auto' | 'default' | 'flex' | 'priority';
  store?: boolean;
  metadata?: Record<string, string>;
  stream_options?: { include_usage?: boolean };
  parallel_tool_calls?: boolean;
  reasoning_effort?: 'low' | 'medium' | 'high';
  verbosity?: 'low' | 'medium' | 'high';
  web_search_options?: {
    search_context_size?: 'low' | 'medium' | 'high';
    user_location?: {
      type: 'approximate';
      approximate?: {
        country?: string;
        region?: string;
        city?: string;
        timezone?: string;
      };
    };
  };
  safety_identifier?: string;
  prompt_cache_key?: string;
}

export interface UsageStats {
  prompt_tokens: number;
  completion_tokens: number;
  total_tokens: number;
  cost?: number;
  generationId?: string;
  model?: string;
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
      content: string | null;
      name?: string;
      tool_calls?: Array<{
        id: string;
        type: string;
        function: {
          name: string;
          arguments: string;
        };
      }>;
      function_call?: {
        name: string;
        arguments: string;
      };
      refusal?: string | null;
      annotations?: any[];
    };
    delta?: {
      role?: string;
      content?: string;
      name?: string;
      tool_calls?: Array<{
        index: number;
        id?: string;
        type?: string;
        function?: {
          name?: string;
          arguments?: string;
        };
      }>;
      function_call?: {
        name?: string;
        arguments?: string;
      };
      refusal?: string | null;
      annotations?: any[];
    };
    finish_reason: string | null;
    logprobs?: {
      content?: Array<{
        token: string;
        logprob: number;
        bytes?: number[];
        top_logprobs?: Array<{
          token: string;
          logprob: number;
          bytes?: number[];
        }>;
      }>;
    } | null;
  }>;
  usage?: UsageStats & {
    prompt_tokens_details?: {
      cached_tokens?: number;
      audio_tokens?: number;
    };
    completion_tokens_details?: {
      reasoning_tokens?: number;
      audio_tokens?: number;
      accepted_prediction_tokens?: number;
      rejected_prediction_tokens?: number;
    };
  };
  service_tier?: string;
  system_fingerprint?: string;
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
      throw new InsufficientCreditsException(1, userCredits);
    }

    // Prepare OpenAI Chat Completions API request with all supported fields
    const apiRequest = {
      model: request.model,
      messages: request.messages,
      stream: request.stream || false,
      ...(request.temperature !== undefined && {
        temperature: request.temperature,
      }),
      ...(request.max_tokens !== undefined && {
        max_tokens: request.max_tokens,
      }),
      ...(request.top_p !== undefined && { top_p: request.top_p }),
      ...(request.n !== undefined && { n: request.n }),
      ...(request.stop !== undefined && { stop: request.stop }),
      ...(request.presence_penalty !== undefined && {
        presence_penalty: request.presence_penalty,
      }),
      ...(request.frequency_penalty !== undefined && {
        frequency_penalty: request.frequency_penalty,
      }),
      ...(request.logit_bias !== undefined && {
        logit_bias: request.logit_bias,
      }),
      ...(request.logprobs !== undefined && { logprobs: request.logprobs }),
      ...(request.top_logprobs !== undefined && {
        top_logprobs: request.top_logprobs,
      }),
      ...(request.user !== undefined && { user: request.user }),
      ...(request.seed !== undefined && { seed: request.seed }),
      ...(request.tools !== undefined && { tools: request.tools }),
      ...(request.tool_choice !== undefined && {
        tool_choice: request.tool_choice,
      }),
      ...(request.response_format !== undefined && {
        response_format: request.response_format,
      }),
      ...(request.service_tier !== undefined && {
        service_tier: request.service_tier,
      }),
      ...(request.store !== undefined && { store: request.store }),
      ...(request.metadata !== undefined && { metadata: request.metadata }),
      ...(request.stream_options !== undefined && {
        stream_options: request.stream_options,
      }),
      ...(request.parallel_tool_calls !== undefined && {
        parallel_tool_calls: request.parallel_tool_calls,
      }),
      ...(request.reasoning_effort !== undefined && {
        reasoning_effort: request.reasoning_effort,
      }),
      ...(request.verbosity !== undefined && { verbosity: request.verbosity }),
      ...(request.web_search_options !== undefined && {
        web_search_options: request.web_search_options,
      }),
      ...(request.safety_identifier !== undefined && {
        safety_identifier: request.safety_identifier,
      }),
      ...(request.prompt_cache_key !== undefined && {
        prompt_cache_key: request.prompt_cache_key,
      }),
    };

    try {
      const response = await fetch(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
            'Content-Type': 'application/json',
            'HTTP-Referer': 'https://kira.id', // Replace with your domain
            'X-Title': 'Kira Cloud API',
          },
          body: JSON.stringify(apiRequest),
        },
      );

      if (!response.ok) {
        throw new InternalServerErrorException(
          `Kira Cloud API error: ${response.statusText}`,
        );
      }

      if (request.stream) {
        return this.handleStreamingResponse(user.id, response, request.model);
      } else {
        return this.handleNonStreamingResponse(user.id, response, request.model);
      }
    } catch (error) {
      console.error('Kira Cloud API error:', error);
      throw new InternalServerErrorException(
        'Failed to process chat completion',
      );
    }
  }

  private async handleStreamingResponse(
    userId: string,
    response: Response,
    model: string,
  ): Promise<ReadableStream> {
    // This method is async but doesn't use await - consider if this is intentional
    const reader = response.body?.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let usageStats: UsageStats | null = null;

    if (!reader) {
      throw new InternalServerErrorException('No response body');
    }

    // Capture the ChatService instance to access methods inside the stream
    const self = this;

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
                  if (usageStats) {
                    await self.processUsageAndDeductCredits(userId, usageStats, usageStats.generationId, model);
                  }
                  controller.enqueue(`data: ${data}\n\n`);
                  break;
                }

                try {
                  const parsed = JSON.parse(data);
                  if (parsed.usage) {
                    usageStats = {
                      prompt_tokens: parsed.usage.prompt_tokens || 0,
                      completion_tokens: parsed.usage.completion_tokens || 0,
                      total_tokens: parsed.usage.total_tokens || 0,
                      cost: parsed.usage.cost,
                      model: parsed.model,
                    };
                  }
                  // Store generation ID for cost calculation
                  if (parsed.id && usageStats && !usageStats.generationId) {
                    usageStats.generationId = parsed.id;
                  }
                  controller.enqueue(`data: ${data}\n\n`);
                } catch {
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

  private async handleNonStreamingResponse(
    userId: string,
    response: Response,
    model: string,
  ): Promise<ChatCompletionResponse> {
    const data: ChatCompletionResponse = await response.json();

    if (data.usage) {
      await this.processUsageAndDeductCredits(userId, data.usage, data.id, model);
    }

    return data;
  }

 private async processUsageAndDeductCredits(
   userId: string,
   usage: UsageStats,
   generationId?: string,
   model?: string,
 ): Promise<void> {
   console.log('processUsageAndDeductCredits called with generationId:', generationId, 'model:', model, 'usage:', usage);

   try {
     let costInCents = 0;
     let totalCost = 0;

     if (model && usage.prompt_tokens !== undefined && usage.completion_tokens !== undefined) {
       // Fetch model pricing from OpenRouter API
       const env = this.configService.get<EnvConfig>('app')!;
       const modelsUrl = 'https://openrouter.ai/api/v1/models';

       console.log('Fetching model pricing for:', model);
       const modelsResponse = await fetch(modelsUrl, {
         headers: {
           Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
         },
       });

       if (modelsResponse.ok) {
         const modelsData = await modelsResponse.json();
         console.log('Models API response received, looking for model:', model);

         const modelData = modelsData.data?.find((m: any) => m.id === model);
         console.log('Model data found:', !!modelData, 'pricing available:', !!modelData?.pricing);

         if (modelData?.pricing) {
           const pricing = modelData.pricing;
           const promptCost = (usage.prompt_tokens * parseFloat(pricing.prompt || '0'));
           const completionCost = (usage.completion_tokens * parseFloat(pricing.completion || '0'));
           const requestCost = parseFloat(pricing.request || '0');
           totalCost = promptCost + completionCost + requestCost;

           console.log(`Model pricing - prompt: $${pricing.prompt}/token, completion: $${pricing.completion}/token, request: $${pricing.request}`);
           console.log(`Calculated costs - prompt: $${promptCost.toFixed(6)}, completion: $${completionCost.toFixed(6)}, request: $${requestCost.toFixed(6)}, total: $${totalCost.toFixed(6)}`);

           // Convert dollars to cents (multiply by 100)
           costInCents = Math.ceil(totalCost * 100);
           console.log(`Cost in cents: ${costInCents} (rounded up from ${totalCost * 100})`);
         } else {
           console.log(`Model ${model} not found in pricing data or no pricing available`);
         }
       } else {
         console.error('Failed to fetch models pricing:', modelsResponse.status, modelsResponse.statusText);
       }
     }

     // If we couldn't get pricing from API, use fallback calculation
     if (costInCents === 0) {
       if (usage.total_tokens) {
         // Rough estimate: assume $0.0001 per token (adjust based on typical model costs)
         totalCost = usage.total_tokens * 0.0001;
         costInCents = Math.ceil(totalCost * 100);

         console.log(`Using fallback calculation - estimated ${costInCents} cents ($${totalCost.toFixed(6)}) for ${usage.total_tokens} total tokens`);
       } else {
         console.error('No pricing available and no token count for fallback calculation');
         throw new Error('Unable to calculate cost - no pricing data and no token usage available');
       }
     }

     // Ensure we have a positive cost before deducting
     if (costInCents <= 0) {
       console.error('Calculated cost is zero or negative:', costInCents);
       throw new Error('Calculated cost must be positive');
     }

     console.log(`About to deduct ${costInCents} credits from user ${userId}`);
     await this.usersService.deductCredits(userId, costInCents);
     console.log(`Successfully deducted ${costInCents} cents ($${totalCost.toFixed(6)}) for ${model || 'unknown model'} completion`);
     console.log(`Total cost processed: $${totalCost.toFixed(6)} (${costInCents} cents)`);

   } catch (error) {
     console.error('Failed to calculate and deduct credits:', error);
     if (error instanceof Error) {
       console.error('Error details:', error.message, error.stack);
     }
     throw error;
   }
 }
}
