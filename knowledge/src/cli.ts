import { existsSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from './check.ts';
import { exclusions } from './exclusions.ts';
import { lookup } from './lookup.ts';
import { build, dump, loadMigrations, migrate, open } from './store.ts';

const root = new URL('../', import.meta.url);
const dbPath = fileURLToPath(new URL('knowledge.db', root));
const dataPath = new URL('data.sql', root);
const photos = fileURLToPath(new URL('photos/', root));
const sideFiles = ['-journal', '-wal', '-shm'];
const migrations = loadMigrations(new URL('migrations/', root));

const usage = `Usage: npm run kb -- <command>

  build [--force]       Rebuild knowledge.db from migrations and data.sql
  migrate               Apply new migrations to knowledge.db
  dump                  Write knowledge.db to data.sql (commit this file)
  check                 Run the entry checklist on Checked and Published entries
  lookup <name>         Find an ingredient or skin goal by name or alias
  exclusions <recipe>   List everything that rules out a recipe`;

/** A photo path counts only if it stays inside photos/ and the file is there. */
function photoExists(path: string): boolean {
  const file = join(photos, path);
  const inside = relative(photos, file);
  return !isAbsolute(path) && !inside.startsWith('..') && !isAbsolute(inside) && existsSync(file);
}

function working() {
  if (!existsSync(dbPath)) throw new Error('No knowledge.db yet. Run: npm run build');
  return open(dbPath);
}

const [command, ...args] = process.argv.slice(2);
try {
  switch (command) {
    case 'build': {
      if (existsSync(dbPath) && !args.includes('--force')) {
        throw new Error('knowledge.db exists and may hold edits not yet dumped. Run "npm run dump" first, or pass --force.');
      }
      // Build beside the working copy and swap it in only once it loads, so a bad data.sql never leaves an empty db.
      const fresh = `${dbPath}.building`;
      for (const file of [fresh, ...sideFiles.map((suffix) => fresh + suffix)]) rmSync(file, { force: true });
      try {
        build(readFileSync(dataPath, 'utf8'), migrations, fresh).close();
      } catch (error) {
        rmSync(fresh, { force: true });
        throw error;
      }
      for (const file of [dbPath, ...sideFiles.map((suffix) => dbPath + suffix)]) rmSync(file, { force: true });
      renameSync(fresh, dbPath);
      console.log('Built knowledge.db from data.sql.');
      break;
    }
    case 'migrate':
      migrate(working(), migrations);
      console.log('knowledge.db is up to date.');
      break;
    case 'dump':
      writeFileSync(dataPath, dump(working()));
      console.log('Wrote data.sql. Review it with git diff, then commit.');
      break;
    case 'check': {
      const problems = check(working(), photoExists);
      for (const { entry, problem } of problems) console.log(`${entry} ${problem}`);
      console.log(problems.length ? `\n${problems.length} problem(s).` : 'Every Checked and Published entry passes.');
      process.exitCode = problems.length ? 1 : 0;
      break;
    }
    case 'lookup': {
      const match = lookup(working(), args.join(' '));
      if (!match) console.log('Nothing found.');
      else if (match.kind === 'skin_goal') console.log(`Skin goal ${match.id}: ${match.name}`);
      else {
        console.log(`Ingredient ${match.id}: ${match.name} (${match.status})`);
        if (match.advisedAgainst) console.log(`Advised against: ${match.advisedAgainst}`);
      }
      break;
    }
    case 'exclusions': {
      const list = exclusions(working(), args[0] ?? '');
      if (!list) throw new Error(`No recipe "${args[0] ?? ''}".`);
      console.log(list.length ? list.map((e) => `${e.id}: ${e.question}`).join('\n') : 'No exclusions.');
      break;
    }
    default:
      console.log(usage);
      process.exitCode = command ? 1 : 0;
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
