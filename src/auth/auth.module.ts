import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { SupabaseAuthGuard } from './supabase-auth.guard';
import { JwtAuthGuard } from './auth.guard';

@Module({
  imports: [ConfigModule],
  providers: [SupabaseAuthGuard, JwtAuthGuard],
  exports: [JwtAuthGuard],
})
export class AuthModule {}
