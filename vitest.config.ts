import { defineConfig } from "vitest/config";

// e2e/ é do Playwright; o Vitest só roda testes unitários e de integração.
export default defineConfig({
  test: {
    exclude: ["**/node_modules/**", "e2e/**"],
    globalSetup: ["api/src/db/setupTestDatabase.ts"],
    // Os testes de integração dividem o mesmo banco: um arquivo por vez.
    fileParallelism: false,
  },
});
