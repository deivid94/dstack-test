import { afterEach, expect, test, vi } from "vitest";
import { requestReservation } from "./requestReservation.ts";

const FORM = { name: "Ana Silva", cpf: "123.456.789-09", date: "2026-12-24" };
const API_URL = "http://localhost:3000";

function stubFetchResponse(status: number, body: unknown): ReturnType<typeof vi.fn> {
  const fakeFetch = vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fakeFetch);
  return fakeFetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

test("201 → { success: true, table, date } e envia o corpo da API", async () => {
  const fakeFetch = stubFetchResponse(201, { id: 7, mesa: 3, "data": "2026-12-24" });

  const outcome = await requestReservation(FORM, API_URL);

  expect(outcome).toEqual({ success: true, table: 3, date: "2026-12-24" });
  const [url, init] = fakeFetch.mock.calls[0] as [string, RequestInit];
  expect(url).toBe("http://localhost:3000/reservas");
  expect(init.method).toBe("POST");
  expect(JSON.parse(init.body as string)).toEqual({ nome: "Ana Silva", cpf: "123.456.789-09", "data": "2026-12-24" });
});

test("409 → mensagem do código", async () => {
  stubFetchResponse(409, { code: "CPF_JA_RESERVADO", message: "qualquer" });

  const outcome = await requestReservation(FORM, API_URL);

  expect(outcome).toEqual({ success: false, message: "Este CPF já tem uma reserva nesta data." });
});

test("fetch rejeita (rede fora) → mensagem genérica, sem lançar", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));

  const outcome = await requestReservation(FORM, API_URL);

  expect(outcome).toEqual({ success: false, message: "Não foi possível reservar agora. Tente novamente." });
});

test("500 sem corpo JSON → mensagem genérica", async () => {
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("Internal", { status: 500 })));

  const outcome = await requestReservation(FORM, API_URL);

  expect(outcome).toEqual({ success: false, message: "Não foi possível reservar agora. Tente novamente." });
});
