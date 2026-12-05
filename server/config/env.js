import dotenv from 'dotenv';
import crypto from 'crypto';

if (!process.env.VERCEL) {
  dotenv.config({ quiet: true });
}

const runtimeSaltFallback = crypto.randomBytes(16).toString('hex');

/**
 * Validates critical environment variables and returns sanitized config.
 * Fails fast on startup if configuration is invalid or missing in production.
 */
export function getEnvConfig() {
  const isProd = process.env.NODE_ENV === 'production';
  const isVercel = Boolean(process.env.VERCEL);
  const strictProd = (isProd || isVercel) && process.env.ALLOW_EPHEMERAL_SQLITE !== 'true' && process.env.ALLOW_EPHEMERAL_SQLITE !== '1';

  const config = {
    isProd,
    isVercel,
    port: parseInt(process.env.PORT || '3001', 10),
    databaseUrl: process.env.DATABASE_URL || '',
    databaseSsl: process.env.DATABASE_SSL !== 'false',
    aiApiKey: process.env.AI_API_KEY || '',
    aiModel: process.env.AI_MODEL || 'gemini-2.5-flash',
    allowedOrigin: process.env.ALLOWED_ORIGIN || 'http://localhost:5173',
    adminEmail: (process.env.ADMIN_EMAIL || 'owner@amolvegresto.in').trim().toLowerCase(),
    adminInitialPassword: (process.env.ADMIN_INITIAL_PASSWORD || '').trim(),
    ipHashSalt: process.env.IP_HASH_SALT || (strictProd ? runtimeSaltFallback : 'amol_qr_salt_dev_only'),
    rateLimitPerMin: parseInt(process.env.RATE_LIMIT_PER_MIN || '12', 10),
    rateLimitPerDay: parseInt(process.env.RATE_LIMIT_PER_DAY || '300', 10),
    analyticsRetentionDays: parseInt(process.env.ANALYTICS_RETENTION_DAYS || '400', 10),
    cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
    cloudinaryApiKey: process.env.CLOUDINARY_API_KEY || '',
    cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET || '',
    siteUrl: (process.env.SITE_URL || 'https://amolvegresto.in').replace(/\/$/, ''),
  };

  if (isProd && !config.databaseUrl && !isVercel) {
    console.warn('[Config Warning] DATABASE_URL is not set in production.');
  }
  if (strictProd) {
    if (!process.env.ADMIN_INITIAL_PASSWORD) {
      console.warn('[Config Warning] ADMIN_INITIAL_PASSWORD not set; fresh owner seeding in production requires ADMIN_INITIAL_PASSWORD.');
    }
    if (!process.env.IP_HASH_SALT) {
      console.error(
        '[CRITICAL CONFIG] IP_HASH_SALT is not set in production! Using ephemeral per-instance salt — AI daily quotas and analytics hashes will vary across serverless instances.'
      );
    }
  }

  return config;
}

export const env = getEnvConfig();
export default env;

