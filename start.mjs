import { spawn, spawnSync } from 'node:child_process';

const knowledge = new URL('./knowledge/', import.meta.url);
const planner = new URL('./planner/', import.meta.url);
const db = spawnSync('pnpm', ['run', 'db:up'], { cwd: knowledge, stdio: 'inherit' });
if (db.error) console.error(db.error.message);
if (db.status !== 0) process.exit(db.status ?? 1);

// Run Node directly so shutdown reaches the servers, not just package manager wrappers.
const server = spawn(process.execPath, ['src/cli.ts', 'serve'], { cwd: knowledge, stdio: ['ignore', 'inherit', 'inherit'] });
const expo = spawn(process.execPath, ['node_modules/expo/bin/cli', 'start', ...process.argv.slice(2)], { cwd: planner, stdio: 'inherit' });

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
