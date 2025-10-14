import { Controller, Get, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/auth.guard';
import { CurrentUser } from './user.decorator';
import type { SupabaseUser } from '../auth/types';
import type { UserProfile } from './users.service';

@Controller('users')
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('profile')
  async getProfile(@CurrentUser() user: SupabaseUser): Promise<UserProfile> {
    return this.usersService.getOrCreateUserProfile(user);
  }

  @Get('credits')
  async getCredits(
    @CurrentUser() user: SupabaseUser,
  ): Promise<{ credits: number }> {
    const credits = await this.usersService.getUserCredits(user.id);
    return { credits };
  }
}
