import { spawn, spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const knowledge = new URL('./knowledge/', import.meta.url);
const app = new URL('./app/', import.meta.url);
// With Neon configured (`neon deploy` wrote DATABASE_URL to .env.local), skip local Docker Postgres.
const envFile = new URL('./.env.local', import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);
if (!process.env.DATABASE_URL) {
  const db = spawnSync('pnpm', ['run', 'db:up'], { cwd: knowledge, stdio: 'inherit' });
  if (db.error) console.error(db.error.message);
  if (db.status !== 0) process.exit(db.status ?? 1);
}

// Run Node directly so shutdown reaches the servers, not just package manager wrappers.
const server = spawn(process.execPath, ['server.ts'], { cwd: knowledge, stdio: ['ignore', 'inherit', 'inherit'] });
const expo = spawn(process.execPath, ['node_modules/expo/bin/cli', 'start', ...process.argv.slice(2)], { cwd: app, stdio: 'inherit' });

function stop(code) {
  if (process.exitCode !== undefined) return;
  process.exitCode = code;
  server.kill();
  expo.kill();
}

server.on('error', console.error).once('close', (code) => stop(code || 1));
expo.on('error', console.error).once('close', (code) => stop(code ?? 1));
process.once('SIGINT', () => stop(130));
process.once('SIGTERM', () => stop(143));
