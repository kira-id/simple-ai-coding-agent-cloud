import { Controller, Get, Post, Body, UseGuards, Param } from '@nestjs/common';
import { CreditsService } from './credits.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../users/user.decorator';
import type { SupabaseUser } from '../auth/types';

@Controller('credits')
@UseGuards(JwtAuthGuard)
export class CreditsController {
  constructor(private readonly creditsService: CreditsService) {}



  @Get('history')
  async getCreditHistory(@CurrentUser() user: SupabaseUser): Promise<any[]> {
    return this.creditsService.getCreditHistory(user.id);
  }

  @Post('deduct')
  async deductCredits(
    @CurrentUser() user: SupabaseUser,
    @Body() body: { amount: number },
  ): Promise<any> {
    return this.creditsService.deductCredits(user.id, body.amount);
  }

  @Get('stats{/days}')
  async getUsageStats(
    @CurrentUser() user: SupabaseUser,
    @Param('days') days?: string,
  ): Promise<any> {
    const daysNum = days ? parseInt(days, 10) : 30;
    return this.creditsService.getUsageStats(user.id, daysNum);
  }
}
