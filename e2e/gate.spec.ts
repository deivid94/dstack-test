import { expect, test } from "@playwright/test";

// Temporário: prova que o Playwright roda. Substituído pelo E2E do fluxo de reserva.
test("playwright funciona", async ({ page }) => {
  await page.setContent("<h1>ok</h1>");
  await expect(page.getByRole("heading")).toHaveText("ok");
});
