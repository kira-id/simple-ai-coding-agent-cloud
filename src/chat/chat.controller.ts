import { Controller, Post, Body, UseGuards, Res } from '@nestjs/common';
import type { Response } from 'express';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../users/user.decorator';
import type { SupabaseUser } from '../auth/types';
import type {
  ChatCompletionRequest,
  ChatCompletionResponse,
} from './chat.service';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post('completions')
  async createCompletion(
    @CurrentUser() user: SupabaseUser,
    @Body() request: ChatCompletionRequest,
    @Res() response: Response,
  ): Promise<void> {
    try {
      if (request.stream) {
        // Handle streaming response
        response.setHeader('Content-Type', 'text/event-stream');
        response.setHeader('Cache-Control', 'no-cache');
        response.setHeader('Connection', 'keep-alive');

        const stream = (await this.chatService.createChatCompletion(
          user,
          request,
        )) as ReadableStream;

        const reader = stream.getReader();

        const pump = async () => {
          try {
            while (true) {
              const { done, value } = await reader.read();
              if (done) {
                response.end();
                break;
              }
              response.write(value);
            }
          } catch (error) {
            console.error('Stream error:', error);
            response.end();
          }
        };

        void pump();
      } else {
        // Handle non-streaming response
        const result = (await this.chatService.createChatCompletion(
          user,
          request,
        )) as ChatCompletionResponse;
        response.json(result);
      }
    } catch (error) {
      console.error('Chat completion error:', error);
      response.status(500).json({ error: 'Internal server error' });
    }
  }
}
