import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { createApp } from "./app.ts";
import { createMemoryRepository } from "./testing/createMemoryRepository.ts";

const SITE_ORIGIN = "http://localhost:5173";
const VALID_BODY = { nome: "Ana Silva", cpf: "123.456.789-09", "data": "2026-12-24" };

let server: Server;
let baseUrl: string;

beforeEach(async () => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  const dependencies = { repository: createMemoryRepository(), totalTables: 10, today: () => "2026-12-19" };
  server = createApp(dependencies, SITE_ORIGIN).listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = `http://localhost:${String((server.address() as AddressInfo).port)}`;
});

afterEach(async () => {
  vi.restoreAllMocks();
  await new Promise((resolve) => server.close(resolve));
});

async function postReservation(body: string): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await fetch(`${baseUrl}/reservas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body,
  });
  return { status: response.status, body: (await response.json()) as Record<string, unknown> };
}

test("POST /reservas válido → 201 { id, mesa: 1, data }", async () => {
  const response = await postReservation(JSON.stringify(VALID_BODY));

  expect(response.status).toBe(201);
  expect(response.body).toEqual({ id: 1, mesa: 1, "data": "2026-12-24" });
});

test("nome só com espaços → 400 DADOS_INVALIDOS", async () => {
  const response = await postReservation(JSON.stringify({ ...VALID_BODY, nome: "   " }));

  expect(response.status).toBe(400);
  expect(response.body.code).toBe("DADOS_INVALIDOS");
});

test("cpf numérico (12345678909 sem aspas) → 400", async () => {
  const response = await postReservation('{"nome":"Ana","cpf":12345678909,"data":"2026-12-24"}');

  expect(response.status).toBe(400);
  expect(response.body.code).toBe("DADOS_INVALIDOS");
});

test("data 2026-02-30 → 400", async () => {
  const response = await postReservation(JSON.stringify({ ...VALID_BODY, "data": "2026-02-30" }));

  expect(response.status).toBe(400);
  expect(response.body.code).toBe("DADOS_INVALIDOS");
});

test("corpo que não é JSON → 400", async () => {
  const response = await postReservation("{nome: Ana");

  expect(response.status).toBe(400);
  expect(response.body.code).toBe("DADOS_INVALIDOS");
});

test("segunda reserva do mesmo CPF na data → 409 CPF_JA_RESERVADO", async () => {
  await postReservation(JSON.stringify(VALID_BODY));

  const response = await postReservation(JSON.stringify({ ...VALID_BODY, cpf: "12345678909" }));

  expect(response.status).toBe(409);
  expect(response.body.code).toBe("CPF_JA_RESERVADO");
});

test("OPTIONS /reservas → 204 com Access-Control-Allow-Origin", async () => {
  const response = await fetch(`${baseUrl}/reservas`, { method: "OPTIONS" });

  expect(response.status).toBe(204);
  expect(response.headers.get("access-control-allow-origin")).toBe(SITE_ORIGIN);
  expect(response.headers.get("access-control-allow-headers")).toBe("Content-Type");
});

test("resposta do POST também traz Access-Control-Allow-Origin", async () => {
  const response = await fetch(`${baseUrl}/reservas`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(VALID_BODY),
  });

  expect(response.headers.get("access-control-allow-origin")).toBe(SITE_ORIGIN);
});

test("corpo acima do limite do express.json() → 400 DADOS_INVALIDOS, não 500", async () => {
  const response = await postReservation(JSON.stringify({ ...VALID_BODY, nome: "A".repeat(200_000) }));

  expect(response.status).toBe(400);
  expect(response.body.code).toBe("DADOS_INVALIDOS");
});
