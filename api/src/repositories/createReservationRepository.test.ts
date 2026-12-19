import { afterAll, beforeEach, expect, test } from "vitest";
import { createPool } from "../db/createPool.ts";
import { readTestDatabaseUrl } from "../db/readTestDatabaseUrl.ts";
import { createReservationRepository } from "./createReservationRepository.ts";

const pool = createPool(readTestDatabaseUrl());
const repository = createReservationRepository(pool);

const ANA = { name: "Ana Silva", cpf: "12345678909", date: "2026-12-24", table: 1 };
const BRUNO = { name: "Bruno Lima", cpf: "52998224725", date: "2026-12-24", table: 2 };

beforeEach(async () => {
  await pool.query("truncate reservas restart identity");
});

afterAll(async () => {
  await pool.end();
});

test("insere e devolve a reserva criada", async () => {
  const outcome = await repository.insertReservation(ANA);

  expect(outcome.kind).toBe("created");
  if (outcome.kind !== "created") {
    return;
  }
  expect(outcome.reservation).toEqual({ id: 1, ...ANA });
});

test("lista as mesas ocupadas da data", async () => {
  await repository.insertReservation(ANA);
  await repository.insertReservation({ ...BRUNO, table: 3 });

  expect(await repository.findTakenTables("2026-12-24")).toEqual([1, 3]);
  expect(await repository.findTakenTables("2026-12-25")).toEqual([]);
});

test("mesa repetida na mesma data → table_taken", async () => {
  await repository.insertReservation(ANA);

  const outcome = await repository.insertReservation({ ...BRUNO, table: 1 });

  expect(outcome).toEqual({ kind: "table_taken" });
});

test("CPF repetido na mesma data → cpf_taken", async () => {
  await repository.insertReservation(ANA);

  const outcome = await repository.insertReservation({ ...ANA, table: 2 });

  expect(outcome).toEqual({ kind: "cpf_taken" });
});

test("corrida: duas inserções da mesma mesa ao mesmo tempo → uma created, uma table_taken", async () => {
  const outcomes = await Promise.all([
    repository.insertReservation(ANA),
    repository.insertReservation({ ...BRUNO, table: 1 }),
  ]);

  const outcomeKinds = outcomes.map((outcome) => outcome.kind).sort();
  expect(outcomeKinds).toEqual(["created", "table_taken"]);
});

test("hasReservationForCpf: true só para o CPF que já reservou na data", async () => {
  await repository.insertReservation(ANA);

  expect(await repository.hasReservationForCpf("2026-12-24", ANA.cpf)).toBe(true);
  expect(await repository.hasReservationForCpf("2026-12-25", ANA.cpf)).toBe(false);
  expect(await repository.hasReservationForCpf("2026-12-24", BRUNO.cpf)).toBe(false);
});
