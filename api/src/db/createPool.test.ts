import { expect, test } from "vitest";
import { createPool } from "./createPool.ts";
import { readTestDatabaseUrl } from "./readTestDatabaseUrl.ts";

// Sem listener de "error", o pg derruba o processo quando o banco reinicia com conexões ociosas.
test("o pool tem listener de erro", async () => {
  const pool = createPool(readTestDatabaseUrl());

  expect(pool.listenerCount("error")).toBe(1);
  await pool.end();
});
