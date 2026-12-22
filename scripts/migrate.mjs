import pg from "pg";
import { databaseConfig } from "./db-config.mjs";
import { readFile } from "node:fs/promises";
if (!process.env.DATABASE_URL) process.loadEnvFile(".env.local");
const client = new pg.Client(databaseConfig());
await client.connect();
try {
  await client.query(
    "BEGIN;SELECT pg_advisory_xact_lock(663333);CREATE TABLE IF NOT EXISTS six_migrations (name text primary key, applied timestamptz default now())",
  );
  for (const file of ["001.sql", "002.sql"]) {
    if (
      !(
        await client.query("SELECT 1 FROM six_migrations WHERE name=$1", [file])
      ).rowCount
    ) {
      await client.query(
        await readFile(new URL(file, import.meta.url), "utf8"),
      );
      await client.query("insert into six_migrations(name) values($1)", [file]);
    }
  }
  await client.query("COMMIT");
} finally {
  await client.end();
}
