import { z } from 'zod';

export enum AppEnv {
  Development = 'development',
  Staging = 'staging',
  Production = 'production',
}

const envSchema = z.object({
  APP_ENV: z.enum(AppEnv).default(AppEnv.Development),
  API_URL: z.string().url().default('https://api-dev.example.com'),
  API_TIMEOUT: z.coerce.number().int().positive().default(15000),
  APP_SCHEME: z.string().min(1).default('myapp'),
});

const parsed = envSchema.safeParse({
  APP_ENV: process.env.EXPO_PUBLIC_APP_ENV,
  API_URL: process.env.EXPO_PUBLIC_API_URL,
  API_TIMEOUT: process.env.EXPO_PUBLIC_API_TIMEOUT,
  APP_SCHEME: process.env.EXPO_PUBLIC_APP_SCHEME,
});

if (!parsed.success) {
  const details = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
  throw new Error(`[env] Invalid environment configuration: ${details}`);
}

export const env = parsed.data;
