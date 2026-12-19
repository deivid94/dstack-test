import { applyMigrations } from "./applyMigrations.ts";
import { createPool } from "./createPool.ts";
import { readTestDatabaseUrl } from "./readTestDatabaseUrl.ts";

// Roda uma vez antes de todos os testes (globalSetup do Vitest).
async function setupTestDatabase(): Promise<void> {
  const pool = createPool(readTestDatabaseUrl());
  try {
    await applyMigrations(pool);
  } catch (error) {
    throw new Error("Banco de testes não respondeu. Rode `npm run db:up` antes dos testes.", { cause: error });
  } finally {
    await pool.end();
  }
}

// O Vitest exige o nome "setup" no globalSetup.
export { setupTestDatabase as setup };
