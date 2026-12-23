import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeJwtFallback = crypto.randomBytes(32).toString('hex');

export const env = {
  PORT: Number(process.env.PORT || 3000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  APP_URL: process.env.APP_URL || 'http://localhost:3000',
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
  MONGODB_DB_NAME: (process.env.MONGODB_DB_NAME || 'scholaris_lms').trim(),
  MONGODB_VECTOR_INDEX: (process.env.MONGODB_VECTOR_INDEX || 'rag_vector_index').trim(),
  GEMINI_API_KEY: (process.env.GEMINI_API_KEY || '').trim(),
  JWT_SECRET: (process.env.JWT_SECRET || '').trim() || runtimeJwtFallback,
  ALLOWED_ORIGINS: (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  ENABLE_DEMO_MODE: process.env.ENABLE_DEMO_MODE !== 'false',
};

export function hasGeminiKey() {
  return Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
}

export function hasMongoUri() {
  return Boolean(env.MONGODB_URI);
}
