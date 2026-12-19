import { defineConfig } from "vitest/config";

// e2e/ é do Playwright; o Vitest só roda testes unitários e de integração.
export default defineConfig({
  test: {
    exclude: ["**/node_modules/**", "e2e/**"],
  },
});
