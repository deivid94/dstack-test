import { expect, test } from "vitest";
import { ZodError } from "zod";
import { parseReservationBody } from "./parseReservationBody.ts";

const VALID_BODY = { nome: "  Ana Silva  ", cpf: "123.456.789-09", "data": "2026-12-24" };

test("converte o corpo válido em ReservationRequest, sem espaços nas pontas do nome", () => {
  expect(parseReservationBody(VALID_BODY)).toEqual({ name: "Ana Silva", cpf: "123.456.789-09", date: "2026-12-24" });
});

test.each([
  ["nome só com espaços", { ...VALID_BODY, nome: "   " }],
  ["cpf numérico", { ...VALID_BODY, cpf: 12345678909 }],
  ["cpf com dígito verificador errado", { ...VALID_BODY, cpf: "12345678900" }],
  ["data que não existe", { ...VALID_BODY, "data": "2026-02-30" }],
  ["campo ausente", { nome: "Ana", cpf: "12345678909" }],
  ["corpo que não é objeto", "texto"],
])("%s → ZodError", (_description, body) => {
  expect(() => parseReservationBody(body)).toThrow(ZodError);
});
