import { Module } from '@nestjs/common';
import { LegacyController } from './legacy.controller';
import { LegacyService } from './legacy.service';
import { UsersModule } from '../users/users.module';

@Module({
  imports: [UsersModule],
  controllers: [LegacyController],
  providers: [LegacyService],
})
export class LegacyModule {}