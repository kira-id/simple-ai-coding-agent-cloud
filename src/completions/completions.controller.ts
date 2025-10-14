import { Controller, Post, Body, Get, UseGuards, Query } from '@nestjs/common';
import { CompletionsService } from './completions.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../users/user.decorator';
import type { SupabaseUser } from '../auth/types';
import type { CompletionRequest } from './completions.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class CompletionsController {
  constructor(private readonly completionsService: CompletionsService) {}

  @Post('completions')
  async createCompletion(
    @CurrentUser() user: SupabaseUser,
    @Body() request: CompletionRequest,
  ): Promise<any> {
    return this.completionsService.createCompletion(user, request);
  }

  @Get('models')
  async getModels(@Query('search') search?: string): Promise<any[]> {
    return this.completionsService.getModels(search);
  }

  @Post('usage')
  async reportUsage(
    @CurrentUser() user: SupabaseUser,
    @Body() body: { hoursUsed: number },
  ): Promise<any> {
    return this.completionsService.reportHourlyUsage(user.id, body.hoursUsed);
  }
}