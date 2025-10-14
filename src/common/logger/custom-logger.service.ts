import { Injectable, LoggerService, LogLevel } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class CustomLoggerService implements LoggerService {
  private readonly isProduction: boolean;

  constructor(private configService: ConfigService) {
    this.isProduction = this.configService.get('NODE_ENV') === 'production';
  }

  log(message: any, context?: string) {
    const timestamp = new Date().toISOString();
    const formattedMessage = `[${timestamp}] [INFO] ${context ? `[${context}] ` : ''}${message}`;

    if (this.isProduction) {
      // In production, you might want to send to external logging service
      console.log(formattedMessage);
    } else {
      console.log(`\x1b[32m${formattedMessage}\x1b[0m`);
    }
  }

  error(message: any, stack?: string, context?: string) {
    const timestamp = new Date().toISOString();
    const formattedMessage = `[${timestamp}] [ERROR] ${context ? `[${context}] ` : ''}${message}`;

    console.error(`\x1b[31m${formattedMessage}\x1b[0m`);
    if (stack) {
      console.error(`\x1b[31m${stack}\x1b[0m`);
    }
  }

  warn(message: any, context?: string) {
    const timestamp = new Date().toISOString();
    const formattedMessage = `[${timestamp}] [WARN] ${context ? `[${context}] ` : ''}${message}`;

    console.warn(`\x1b[33m${formattedMessage}\x1b[0m`);
  }

  debug(message: any, context?: string) {
    if (!this.isProduction) {
      const timestamp = new Date().toISOString();
      const formattedMessage = `[${timestamp}] [DEBUG] ${context ? `[${context}] ` : ''}${message}`;

      console.debug(`\x1b[36m${formattedMessage}\x1b[0m`);
    }
  }

  verbose(message: any, context?: string) {
    if (!this.isProduction) {
      const timestamp = new Date().toISOString();
      const formattedMessage = `[${timestamp}] [VERBOSE] ${context ? `[${context}] ` : ''}${message}`;

      console.log(`\x1b[37m${formattedMessage}\x1b[0m`);
    }
  }
}