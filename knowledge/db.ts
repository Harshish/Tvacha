import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

// `neon deploy` writes DATABASE_URL to the repo root's .env.local. Without it, use local Docker Postgres.
const envFile = fileURLToPath(new URL('../.env.local', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export const usesNeon = Boolean(process.env.DATABASE_URL);

function connectionString(): string {
  const url = process.env.DATABASE_URL;
  if (!url) return 'postgres://tvacha:tvacha@127.0.0.1:5433/tvacha';
  // pg already treats sslmode=require as verify-full; say so to keep that behavior and silence its warning.
  const parsed = new URL(url);
  if (parsed.searchParams.get('sslmode') === 'require') parsed.searchParams.set('sslmode', 'verify-full');
  return parsed.toString();
}

// DATABASE_URL is Neon's pooled endpoint, right for app traffic.
export const db = new pg.Pool({ connectionString: connectionString() });
