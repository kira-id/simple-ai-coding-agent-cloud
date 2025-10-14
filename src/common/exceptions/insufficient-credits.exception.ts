import { BadRequestException } from '@nestjs/common';

export class InsufficientCreditsException extends BadRequestException {
  constructor(required: number, available: number) {
    super({
      message: `Insufficient credits. Required: ${required}, Available: ${available}`,
      error: 'Insufficient Credits',
      statusCode: 400,
      required,
      available,
    });
  }
}