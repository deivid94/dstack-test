import { expect, test, type Page } from "@playwright/test";

// CPF válido aleatório e data aleatória daqui a 1–3 anos: execuções repetidas não colidem no banco.
function calculateCheckDigit(digits: number[]): number {
  const firstWeight = digits.length + 1;
  const weightedSum = digits.reduce((sum, digit, index) => sum + digit * (firstWeight - index), 0);
  const remainder = weightedSum % 11;
  if (remainder < 2) {
    return 0;
  }
  return 11 - remainder;
}

function generateValidCpf(): string {
  const baseDigits = Array.from({ length: 9 }, () => Math.floor(Math.random() * 10));
  baseDigits[0] = 1 + Math.floor(Math.random() * 9);
  const firstCheckDigit = calculateCheckDigit(baseDigits);
  const secondCheckDigit = calculateCheckDigit([...baseDigits, firstCheckDigit]);
  return [...baseDigits, firstCheckDigit, secondCheckDigit].join("");
}

function generateFutureDate(): string {
  const daysAhead = 365 + Math.floor(Math.random() * 730);
  const futureDate = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  return futureDate.toISOString().slice(0, 10);
}

async function submitReservation(page: Page, cpf: string, date: string): Promise<void> {
  await page.getByLabel("Nome").fill("Ana Silva");
  await page.getByLabel("CPF").fill(cpf);
  await page.getByLabel("Data").fill(date);
  await page.getByRole("button", { name: "Reservar" }).click();
}

test("cliente reserva uma mesa", async ({ page }) => {
  await page.goto("/");

  await submitReservation(page, generateValidCpf(), generateFutureDate());

  await expect(page.getByRole("status")).toHaveText(/Mesa \d+ reservada para \d{2}\/\d{2}!/);
});

test("mesmo CPF na mesma data mostra o erro em português", async ({ page }) => {
  const cpf = generateValidCpf();
  const date = generateFutureDate();
  await page.goto("/");
  await submitReservation(page, cpf, date);
  await expect(page.getByRole("status")).toHaveText(/Mesa \d+ reservada/);

  await submitReservation(page, cpf, date);

  await expect(page.getByRole("status")).toHaveText("❌ Este CPF já tem uma reserva nesta data.");
});
