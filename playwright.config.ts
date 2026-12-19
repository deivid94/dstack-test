import { defineConfig, devices } from "@playwright/test";

// Portas próprias do E2E (3100 e 5174) para não reaproveitar um `api:dev` ligado no banco de desenvolvimento.
const API_URL = "http://localhost:3100";
const SITE_URL = "http://localhost:5174";
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? "postgres://restaurante:restaurante@localhost:5432/restaurante_test";

export default defineConfig({
  testDir: "./e2e",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  use: { baseURL: SITE_URL },
  webServer: [
    {
      name: "API",
      command: "npm run api:dev",
      env: { PORT: "3100", DATABASE_URL: TEST_DATABASE_URL, CORS_ORIGIN: SITE_URL },
      // GET / da API responde 404, então espera a mensagem de "ouvindo".
      wait: { stdout: /ouvindo na porta/ },
      stdout: "pipe",
      reuseExistingServer: false,
    },
    {
      name: "Front",
      command: "npx vite web --port 5174",
      env: { VITE_API_URL: API_URL },
      url: SITE_URL,
      reuseExistingServer: false,
    },
  ],
});
