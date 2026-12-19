import { expect, test } from "vitest";
import { normalizeCpf } from "./normalizeCpf.ts";

test("remove a máscara e deixa só os dígitos", () => {
  expect(normalizeCpf("123.456.789-09")).toBe("12345678909");
});
