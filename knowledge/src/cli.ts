import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { check } from './check.ts';
import { exclusions } from './exclusions.ts';
import { exportLibrary } from './export.ts';
import { importHarvest } from './import.ts';
import { lookup } from './lookup.ts';
import { libraryServer } from './serve.ts';
import {
  adminUrl, createDatabase, databaseName, dump, loadMigrations, migrate, rebuild, schemaVersion, withDb, type Db,
} from './store.ts';

const root = new URL('../', import.meta.url);
const dataPath = new URL('data.sql', root);
const photos = fileURLToPath(new URL('photos/', root));
const migrations = loadMigrations(new URL('migrations/', root));
const port = Number(process.env.KNOWLEDGE_PORT ?? 8787);

const usage = `Usage: npm run kb -- <command>

  build [--force]       Rebuild the ${databaseName} database from migrations and data.sql
  migrate               Apply new migrations to the database
  dump                  Write the database to data.sql (commit this file)
  check                 Run the entry checklist on Checked and Published entries
  lookup <name>         Find an ingredient or skin goal by name or alias
  exclusions <recipe>   List everything that rules out a recipe
  import                Add harvest/data/*.csv to the database (run npm run harvest first)
  serve                 Serve the app's recipe library at http://<this machine>:${port}/library (KNOWLEDGE_PORT)

Start Postgres first: npm run db:up`;

/** A photo path counts only if it stays inside photos/ and the file is there. */
function photoExists(path: string): boolean {
  const file = join(photos, path);
  const inside = relative(photos, file);
  return !isAbsolute(path) && !inside.startsWith('..') && !isAbsolute(inside) && existsSync(file);
}

// Runs `work` against the working database, explaining what to do when it has not been built yet.
const working = <T>(work: (db: Db) => Promise<T>) => withDb(databaseName, work).catch((error: Error & { code?: string }) => {
  throw error.code === '3D000' ? new Error(`No ${databaseName} database yet. Run: npm run build`) : error;
});

// Rebuilds in place, in one transaction: a bad data.sql leaves the current data untouched.
async function build(force: boolean) {
  const created = await createDatabase(databaseName).then(() => true, (error: { code?: string }) => {
    if (error.code === '42P04') return false; // already exists
    throw error;
  });
  await working(async (db) => {
    if (!created && !force && await schemaVersion(db) > 0) {
      throw new Error(`${databaseName} exists and may hold edits not yet dumped. Run "npm run dump" first, or pass --force.`);
    }
    await rebuild(db, readFileSync(dataPath, 'utf8'), migrations);
  });
}

const [command, ...args] = process.argv.slice(2);
try {
  switch (command) {
    case 'build':
      await build(args.includes('--force'));
      console.log(`Built ${databaseName} from data.sql.`);
      break;
    case 'migrate':
      await working((db) => migrate(db, migrations));
      console.log(`${databaseName} is up to date.`);
      break;
    case 'dump':
      writeFileSync(dataPath, await working(dump));
      console.log('Wrote data.sql. Review it with git diff, then commit.');
      break;
    case 'check': {
      const problems = await working((db) => check(db, photoExists));
      for (const { entry, problem } of problems) console.log(`${entry} ${problem}`);
      console.log(problems.length ? `\n${problems.length} problem(s).` : 'Every Checked and Published entry passes.');
      process.exitCode = problems.length ? 1 : 0;
      break;
    }
    case 'lookup': {
      const match = await working((db) => lookup(db, args.join(' ')));
      if (!match) console.log('Nothing found.');
      else if (match.kind === 'skin_goal') console.log(`Skin goal ${match.id}: ${match.name}`);
      else if (match.kind === 'substance') console.log(`Substance ${match.id}: ${match.name}${match.hazard ? `\nHazard: ${match.hazard}` : ''}`);
      else {
        console.log(`Ingredient ${match.id}: ${match.name} (${match.status})`);
        if (match.advisedAgainst) console.log(`Advised against: ${match.advisedAgainst}`);
      }
      break;
    }
    case 'exclusions': {
      const list = await working((db) => exclusions(db, args[0] ?? ''));
      if (!list) throw new Error(`No recipe "${args[0] ?? ''}".`);
      console.log(list.length ? list.map((e) => `${e.id}: ${e.question}`).join('\n') : 'No exclusions.');
      break;
    }
    case 'serve': {
      // Fail now, not on the app's first request, when the database is missing.
      const library = await working((db) => exportLibrary(db, { drafts: true }));
      const unpublished = library.recipes.filter((r) => r.status !== 'published').length;
      // Every interface, so a phone on the same network can reach it.
      libraryServer((drafts) => working((db) => exportLibrary(db, { drafts })), { log: true }).listen(port, '0.0.0.0', () => {
        console.log(`Serving ${library.recipes.length} recipes (${unpublished} not yet published, only with ?drafts=1) at http://0.0.0.0:${port}/library`);
      });
      break;
    }
    case 'import': {
      const report = await working((db) => importHarvest(db, new URL('harvest/data/', root)));
      console.log(Object.entries(report).map(([table, rows]) => `${table}: ${rows}`).join('\n'));
      console.log('Imported. Review drafts, then run npm run dump and commit data.sql.');
      break;
    }
    default:
      console.log(usage);
      process.exitCode = command ? 1 : 0;
  }
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(/ECONNREFUSED/.test(message) || (error as { code?: string }).code === 'ECONNREFUSED'
    ? `Cannot reach Postgres at ${new URL(adminUrl).host}. Start it with: npm run db:up` : message);
  process.exitCode = 1;
}
