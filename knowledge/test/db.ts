import { randomUUID } from 'node:crypto';
import type { TestContext } from 'node:test';
import { connect, createDatabase, dropDatabase, load, loadMigrations, type Db, type Migration } from '../src/store.ts';

export const migrations = loadMigrations(new URL('../migrations/', import.meta.url));

/** An empty database of its own for one test, dropped when the test ends. Needs `docker compose up -d`. */
export async function fresh(t: TestContext): Promise<Db> {
  const name = `kb_test_${randomUUID().replaceAll('-', '')}`;
  await createDatabase(name);
  const db = await connect(name);
  t.after(async () => {
    await db.end();
    await dropDatabase(name);
  });
  return db;
}

/** A fresh database with the schema and `data` loaded. */
export async function knowledge(t: TestContext, data = '-- schema_version: 1\n', using: Migration[] = migrations): Promise<Db> {
  const db = await fresh(t);
  await load(db, data, using);
  return db;
}
