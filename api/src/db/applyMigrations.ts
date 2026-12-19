import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Pool } from "pg";

const MIGRATIONS_FOLDER = join(import.meta.dirname, "migrations");

export async function applyMigrations(pool: Pool): Promise<void> {
  const fileNames = await readdir(MIGRATIONS_FOLDER);
  const migrationFiles = fileNames.filter((fileName) => fileName.endsWith(".sql")).sort();
  for (const migrationFile of migrationFiles) {
    const migrationSql = await readFile(join(MIGRATIONS_FOLDER, migrationFile), "utf8");
    await pool.query(migrationSql);
  }
}
