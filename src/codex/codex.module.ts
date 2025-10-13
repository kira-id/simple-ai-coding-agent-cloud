import { Module } from '@nestjs/common';
import { CodexController } from './codex.controller';
import { CodexService } from './codex.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [CodexController],
  providers: [CodexService],
})
export class CodexModule {}