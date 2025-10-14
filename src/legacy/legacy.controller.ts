import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { LegacyService } from './legacy.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../users/user.decorator';
import type { SupabaseUser } from '../auth/types';
import type { LegacyCompletionRequest } from './legacy.service';

@Controller()
@UseGuards(JwtAuthGuard)
export class LegacyController {
  constructor(private readonly legacyService: LegacyService) {}

  @Post('completions')
  async createCompletion(
    @CurrentUser() user: SupabaseUser,
    @Body() request: LegacyCompletionRequest,
  ): Promise<any> {
    return this.legacyService.createLegacyCompletion(user, request);
  }

  @Get('models')
  async getModels(): Promise<any[]> {
    return this.legacyService.getLegacyModels();
  }

  @Post('usage')
  async reportUsage(
    @CurrentUser() user: SupabaseUser,
    @Body() body: { hoursUsed: number },
  ): Promise<any> {
    return this.legacyService.reportHourlyUsage(user.id, body.hoursUsed);
  }
}