import { Controller, Get, Post, Body, UseGuards, Param } from '@nestjs/common';
import { CreditsService, CreditPackage } from './credits.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../users/user.decorator';
import type { SupabaseUser } from '../auth/jwt.strategy';

@Controller('credits')
@UseGuards(JwtAuthGuard)
export class CreditsController {
  constructor(private readonly creditsService: CreditsService) {}

  @Get('packages')
  getAvailablePackages(): CreditPackage[] {
    return this.creditsService.getAvailablePackages();
  }

  @Post('purchase/:packageId')
  async purchaseCredits(
    @CurrentUser() user: SupabaseUser,
    @Param('packageId') packageId: string,
    @Body() body: { paymentMethodId?: string }
  ): Promise<any> {
    return this.creditsService.purchaseCredits(user.id, packageId, body.paymentMethodId);
  }

  @Get('history')
  async getCreditHistory(@CurrentUser() user: SupabaseUser): Promise<any[]> {
    return this.creditsService.getCreditHistory(user.id);
  }

  @Get('stats/:days?')
  async getUsageStats(
    @CurrentUser() user: SupabaseUser,
    @Param('days') days?: string
  ): Promise<any> {
    const daysNum = days ? parseInt(days, 10) : 30;
    return this.creditsService.getUsageStats(user.id, daysNum);
  }
}