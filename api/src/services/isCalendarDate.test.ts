import { expect, test } from "vitest";
import { isCalendarDate } from "./isCalendarDate.ts";

test("aceita data real no formato YYYY-MM-DD", () => {
  expect(isCalendarDate("2026-12-24")).toBe(true);
});

test("aceita 29 de fevereiro em ano bissexto", () => {
  expect(isCalendarDate("2028-02-29")).toBe(true);
});

test("rejeita data que não existe no calendário", () => {
  expect(isCalendarDate("2026-02-30")).toBe(false);
});

test("rejeita formato brasileiro", () => {
  expect(isCalendarDate("24/12/2026")).toBe(false);
});
