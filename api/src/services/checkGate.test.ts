import { expect, test } from "vitest";
import { checkGate } from "./checkGate.js";

test("portão funciona", () => {
  expect(checkGate()).toBe(true);
});
