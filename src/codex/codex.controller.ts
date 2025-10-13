import { Controller, Post, Body, Get, UseGuards } from '@nestjs/common';
import { CodexService } from './codex.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../users/user.decorator';
import type { SupabaseUser } from '../auth/jwt.strategy';
import type { CodexCompletionRequest } from './codex.service';

@Controller('codex')
@UseGuards(JwtAuthGuard)
export class CodexController {
  constructor(private readonly codexService: CodexService) {}

  @Post('completions')
  async createCompletion(
    @CurrentUser() user: SupabaseUser,
    @Body() request: CodexCompletionRequest,
  ): Promise<any> {
    return this.codexService.createCodexCompletion(user, request);
  }

  @Get('models')
  async getModels(): Promise<any[]> {
    return this.codexService.getCodexModels();
  }

  @Post('usage')
  async reportUsage(
    @CurrentUser() user: SupabaseUser,
    @Body() body: { hoursUsed: number },
  ): Promise<any> {
    return this.codexService.reportHourlyUsage(user.id, body.hoursUsed);
  }
}