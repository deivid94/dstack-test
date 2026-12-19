import { expect, test } from "vitest";
import { readEnvironment } from "./readEnvironment.ts";

const REQUIRED = { DATABASE_URL: "postgres://localhost/restaurante", CORS_ORIGIN: "http://localhost:5173" };

test("aplica padrões PORT 3000 e TOTAL_MESAS 10", () => {
  expect(readEnvironment(REQUIRED)).toEqual({
    port: 3000,
    databaseUrl: REQUIRED.DATABASE_URL,
    totalTables: 10,
    corsOrigin: REQUIRED.CORS_ORIGIN,
  });
});

test("lê PORT e TOTAL_MESAS informados", () => {
  const environment = readEnvironment({ ...REQUIRED, PORT: "8080", TOTAL_MESAS: "4" });

  expect(environment.port).toBe(8080);
  expect(environment.totalTables).toBe(4);
});

test.each(["abc", "0", "2.5"])("TOTAL_MESAS '%s' → erro citando TOTAL_MESAS", (totalTables) => {
  expect(() => readEnvironment({ ...REQUIRED, TOTAL_MESAS: totalTables })).toThrow(/TOTAL_MESAS/);
});

test("sem DATABASE_URL → erro citando DATABASE_URL", () => {
  expect(() => readEnvironment({ CORS_ORIGIN: REQUIRED.CORS_ORIGIN })).toThrow(/DATABASE_URL/);
});

test("sem CORS_ORIGIN → erro citando CORS_ORIGIN", () => {
  expect(() => readEnvironment({ DATABASE_URL: REQUIRED.DATABASE_URL })).toThrow(/CORS_ORIGIN/);
});
