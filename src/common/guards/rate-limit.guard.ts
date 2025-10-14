import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  protected async shouldSkip(context: ExecutionContext): Promise<boolean> {
    // Skip rate limiting for health checks or specific endpoints if needed
    const request = context.switchToHttp().getRequest();
    const skipPaths = ['/health', '/metrics'];

    return skipPaths.some(path => request.url.includes(path));
  }
}