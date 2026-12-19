import { defineConfig, devices } from "@playwright/test";

// webServer (API + front) entra quando o front existir (ver plano).
export default defineConfig({
  testDir: "./e2e",
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
