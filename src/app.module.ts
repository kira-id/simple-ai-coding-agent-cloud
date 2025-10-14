import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { CreditsModule } from './credits/credits.module';
import { CompletionsModule } from './completions/completions.module';
import { UsersModule } from './users/users.module';
import { CommonModule } from './common/common.module';
import configuration from './config/configuration';
import { EnvConfig } from './config/env.validation';

@Module({
  imports: [
    ConfigModule.forRoot({
      load: [configuration],
      isGlobal: true,
    }),
    ThrottlerModule.forRootAsync({
      useFactory: (configService: ConfigService) => {
        const env = configService.get<EnvConfig>('app')!;
        return {
          throttlers: [
            {
              ttl: env.THROTTLE_TTL,
              limit: env.THROTTLE_LIMIT,
            },
          ],
        };
      },
      inject: [ConfigService],
    }),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.register({
      global: true,
    }),
    AuthModule,
    ChatModule,
    CreditsModule,
    CompletionsModule,
    UsersModule,
    CommonModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
