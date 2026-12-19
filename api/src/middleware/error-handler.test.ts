import type { NextFunction, Request, Response } from "express";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { DomainError } from "../errors/domainError.ts";
import { errorHandler } from "./error-handler.ts";

interface CapturedResponse {
  statusCode: number | undefined;
  body: Record<string, unknown> | undefined;
}

function runErrorHandler(error: unknown): CapturedResponse {
  const captured: CapturedResponse = { statusCode: undefined, body: undefined };
  const response = {
    headersSent: false,
    status(statusCode: number) {
      captured.statusCode = statusCode;
      return this;
    },
    json(body: Record<string, unknown>) {
      captured.body = body;
      return this;
    },
  };
  const request = { method: "POST", originalUrl: "/reservas" };
  const nextMiddleware = vi.fn();
  errorHandler(error, request as unknown as Request, response as unknown as Response, nextMiddleware as NextFunction);
  return captured;
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

test("DomainError CPF_JA_RESERVADO → 409 { code, message }", () => {
  const response = runErrorHandler(new DomainError("CPF_JA_RESERVADO", "Este CPF já tem uma reserva nesta data."));

  expect(response.statusCode).toBe(409);
  expect(response.body).toEqual({ code: "CPF_JA_RESERVADO", message: "Este CPF já tem uma reserva nesta data." });
});

test("DomainError SEM_MESA_DISPONIVEL → 409", () => {
  const response = runErrorHandler(new DomainError("SEM_MESA_DISPONIVEL", "Não há mesas livres nesta data."));

  expect(response.statusCode).toBe(409);
  expect(response.body?.code).toBe("SEM_MESA_DISPONIVEL");
});

test("DomainError DATA_NO_PASSADO → 400", () => {
  const response = runErrorHandler(new DomainError("DATA_NO_PASSADO", "A data não pode ser anterior a hoje."));

  expect(response.statusCode).toBe(400);
  expect(response.body?.code).toBe("DATA_NO_PASSADO");
});

test("ZodError → 400 DADOS_INVALIDOS", () => {
  const zodError = z.object({ nome: z.string() }).safeParse({ nome: 42 }).error;

  const response = runErrorHandler(zodError);

  expect(response.statusCode).toBe(400);
  expect(response.body?.code).toBe("DADOS_INVALIDOS");
  expect(typeof response.body?.message).toBe("string");
});

test("JSON malformado → 400 DADOS_INVALIDOS", () => {
  const parseError = Object.assign(new SyntaxError("Unexpected token"), { type: "entity.parse.failed", status: 400, expose: true });

  const response = runErrorHandler(parseError);

  expect(response.statusCode).toBe(400);
  expect(response.body?.code).toBe("DADOS_INVALIDOS");
});

test("erro desconhecido fora de development → 500 sem stack, com errorId", () => {
  vi.stubEnv("NODE_ENV", "production");

  const response = runErrorHandler(new Error("senha do banco vazou"));

  expect(response.statusCode).toBe(500);
  expect(response.body?.stack).toBeUndefined();
  expect(response.body?.message).toBe("Erro interno do servidor");
  expect(typeof response.body?.errorId).toBe("string");
});
