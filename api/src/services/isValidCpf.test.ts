import { expect, test } from "vitest";
import { isValidCpf } from "./isValidCpf.ts";

test("aceita CPF válido com máscara", () => {
  expect(isValidCpf("123.456.789-09")).toBe(true);
});

test("aceita CPF válido sem máscara", () => {
  expect(isValidCpf("12345678909")).toBe(true);
});

test("rejeita dígito verificador errado", () => {
  expect(isValidCpf("12345678900")).toBe(false);
});

test("rejeita sequência repetida", () => {
  expect(isValidCpf("111.111.111-11")).toBe(false);
});

test("rejeita CPF com 10 dígitos", () => {
  expect(isValidCpf("1234567890")).toBe(false);
});
