import { expect, test } from "vitest";
import { formatCpfMask } from "./formatCpfMask.ts";

test.each([
  ["123", "123"],
  ["1234", "123.4"],
  ["1234567", "123.456.7"],
  ["1234567890", "123.456.789-0"],
  ["12345678909", "123.456.789-09"],
  ["123.456.789-0999", "123.456.789-09"],
  ["abc", ""],
])("formatCpfMask(%s) → %s", (typed, masked) => {
  expect(formatCpfMask(typed)).toBe(masked);
});
