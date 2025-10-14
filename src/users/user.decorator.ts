import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { SupabaseUser } from '../auth/types';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): SupabaseUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user as SupabaseUser;
  },
);
