import { registerAs } from '@nestjs/config';
import { envSchema, EnvConfig } from './env.validation';

export default registerAs('app', (): EnvConfig => {
  const validatedEnv = envSchema.parse(process.env);
  return validatedEnv;
});
