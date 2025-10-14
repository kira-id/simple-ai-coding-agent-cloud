import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from '../../config/env.validation';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private configService: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const apiKey = this.extractApiKey(request);

    if (!apiKey) {
      throw new UnauthorizedException('API key is required');
    }

    const env = this.configService.get<EnvConfig>('app')!;

    // For now, we'll allow any valid API key structure
    // In production, you might want to validate against a database
    if (!this.isValidApiKeyFormat(apiKey)) {
      throw new UnauthorizedException('Invalid API key format');
    }

    // Store API key in request for later use
    request.apiKey = apiKey;

    return true;
  }

  private extractApiKey(request: any): string | null {
    // Check Authorization header first (Bearer token style)
    const authHeader = request.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      return authHeader.substring(7);
    }

    // Check for API key in custom header
    return request.headers['x-api-key'] || request.headers['api-key'] || null;
  }

  private isValidApiKeyFormat(apiKey: string): boolean {
    // Basic validation: should be a non-empty string, minimum length
    return Boolean(apiKey && apiKey.length >= 20 && /^[A-Za-z0-9_-]+$/.test(apiKey));
  }
}