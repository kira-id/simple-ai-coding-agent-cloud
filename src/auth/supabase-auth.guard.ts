import {
  Injectable,
  CanActivate,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { EnvConfig } from '../config/env.validation';
import { SupabaseUser } from './types';

@Injectable()
export class SupabaseAuthGuard implements CanActivate {
  private supabase: SupabaseClient;

  constructor(private configService: ConfigService) {
    const env = this.configService.get<EnvConfig>('app')!;
    this.supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const token = this.extractTokenFromHeader(request);

    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    try {
      // Verify the JWT token with Supabase
      const {
        data: { user },
      } = await this.supabase.auth.getUser(token);

      if (!user) {
        throw new UnauthorizedException('Invalid token');
      }

      // Attach the user to the request object
      request.user = {
        id: user.id,
        email: user.email!,
        role: user.role,
        app_metadata: user.app_metadata,
        user_metadata: user.user_metadata,
      } as SupabaseUser;

      return true;
    } catch {
      throw new UnauthorizedException('Token validation failed');
    }
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] =
      (request.headers as any).authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
