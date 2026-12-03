import { readFileSync } from "node:fs";
import { db, usesNeon } from "./db.ts";

// Loads schema.sql then seed.sql into the Neon database in one transaction.
// Refuses if the recipe table already exists, so it never touches live data.

if (!usesNeon) {
  console.error("No DATABASE_URL. Run `neon deploy` from the repo root first.");
  process.exit(1);
}

const client = await db.connect();
try {
  const { rows } = await client.query<{ exists: boolean }>(
    `SELECT to_regclass('public.recipe') IS NOT NULL AS exists`,
  );
  if (rows[0].exists) throw new Error("Tables already exist; nothing loaded.");
  await client.query("BEGIN");
  for (const file of ["schema.sql", "seed.sql"]) {
    await client.query(readFileSync(new URL(file, import.meta.url), "utf8"));
  }
  await client.query("COMMIT");
  console.log("Loaded schema.sql and seed.sql into Neon.");
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  client.release();
  await db.end();
}
