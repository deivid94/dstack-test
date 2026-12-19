import { expect, test } from "vitest";
import { getTodayInSaoPaulo } from "./getTodayInSaoPaulo.ts";

test("22h30 do dia 19 em SP (01h30 UTC do dia 20) ainda é dia 19", () => {
  expect(getTodayInSaoPaulo(new Date("2026-12-20T01:30:00Z"))).toBe("2026-12-19");
});

test("meio da tarde em UTC é o mesmo dia em SP", () => {
  expect(getTodayInSaoPaulo(new Date("2026-12-19T15:00:00Z"))).toBe("2026-12-19");
});

test("meia-noite em SP (03h UTC) já é o dia seguinte", () => {
  expect(getTodayInSaoPaulo(new Date("2026-12-20T03:00:00Z"))).toBe("2026-12-20");
});
