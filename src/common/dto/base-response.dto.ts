export class BaseResponseDto<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  timestamp: string;
  path: string;
}

export class ErrorResponseDto {
  success: false;
  error: string;
  message: string;
  statusCode: number;
  timestamp: string;
  path: string;
}