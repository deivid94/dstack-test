const DEFAULT_TEST_DATABASE_URL = "postgres://restaurante:restaurante@localhost:5432/restaurante_test";

export function readTestDatabaseUrl(): string {
  const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL;
  return testDatabaseUrl;
}
