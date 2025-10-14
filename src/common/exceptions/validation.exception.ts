import { BadRequestException } from '@nestjs/common';

export class ValidationException extends BadRequestException {
  constructor(message: string, details?: any) {
    super({
      message,
      error: 'Validation Error',
      statusCode: 400,
      details,
    });
  }
}