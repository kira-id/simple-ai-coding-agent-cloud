import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { SupabaseClient, createClient } from '@supabase/supabase-js';
import { EnvConfig } from '../config/env.validation';

export interface SupabaseUser {
  id: string;
  email: string;
  role?: string;
  app_metadata?: any;
  user_metadata?: any;
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  private supabase: SupabaseClient;

  constructor(private configService: ConfigService) {
    const env = configService.get<EnvConfig>('app')!;

    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: env.JWT_SECRET,
    });

    this.supabase = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
  }

  async validate(payload: any): Promise<SupabaseUser> {
    try {
      // Verify the JWT token with Supabase
      const { data: { user }, error } = await this.supabase.auth.getUser(payload.sub);

      if (error || !user) {
        throw new UnauthorizedException('Invalid token');
      }

      return {
        id: user.id,
        email: user.email!,
        role: user.role,
        app_metadata: user.app_metadata,
        user_metadata: user.user_metadata,
      };
    } catch (error) {
      throw new UnauthorizedException('Token validation failed');
    }
  }
}