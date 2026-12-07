import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

export const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// Minimal .env loader for local development. Real env vars always win.
const envFile = path.join(root, '.env');
if (fs.existsSync(envFile)) process.loadEnvFile(envFile);

const env = process.env;
const isProd = env.NODE_ENV === 'production';

if (isProd) {
  const missing = ['DATABASE_URL', 'JWT_SECRET', 'FRONTEND_URL'].filter((k) => !env[k]);
  if (missing.length) throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
}

export const config = {
  isProd,
  port: Number(env.PORT || 4000),
  databaseUrl: env.DATABASE_URL || '',
  dataDir: env.DATA_DIR || path.join(root, '.data'),
  jwtSecret: env.JWT_SECRET || crypto.randomBytes(32).toString('hex'),
  cronSecret: env.CRON_SECRET || '',
  revalidateSecret: env.REVALIDATE_SECRET || '',
  adminEmail: (env.ADMIN_EMAIL || '').trim().toLowerCase(),
  adminPassword: env.ADMIN_PASSWORD || '',
  frontendUrls: (env.FRONTEND_URL || 'http://localhost:3000')
    .split(',').map((s) => s.trim().replace(/\/$/, '')).filter(Boolean),
  supabaseUrl: (env.SUPABASE_URL || '').replace(/\/$/, ''),
  supabaseKey: env.SUPABASE_SERVICE_ROLE_KEY || '',
  bucket: env.SUPABASE_BUCKET || 'media',
  openaiKey: env.OPENAI_API_KEY || '',
  openaiModel: env.OPENAI_MODEL || 'gpt-4o-mini',
  openaiBaseUrl: (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, ''),
  publicUrl: (env.PUBLIC_URL || env.RENDER_EXTERNAL_URL || '').replace(/\/$/, ''),
};
