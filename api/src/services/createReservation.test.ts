import { expect, test } from "vitest";
import { DomainError } from "../errors/domainError.ts";
import type {
  InsertOutcome,
  NewReservation,
  ReservationRepository,
} from "../repositories/createReservationRepository.ts";
import { createReservation } from "./createReservation.ts";

const TODAY = "2026-12-19";
const ANA = { name: "Ana Silva", cpf: "12345678909", date: "2026-12-24" };
const BRUNO_CPF = "52998224725";

// Repository falso em memória que respeita UNIQUE (data, mesa) e UNIQUE (data, cpf).
function createMemoryRepository(): ReservationRepository & { saved: NewReservation[] } {
  const saved: NewReservation[] = [];
  async function findTakenTables(date: string): Promise<number[]> {
    const takenTables = saved.filter((reservation) => reservation.date === date).map((reservation) => reservation.table);
    return Promise.resolve(takenTables.sort((first, second) => first - second));
  }
  async function insertReservation(reservation: NewReservation): Promise<InsertOutcome> {
    const sameDate = saved.filter((existing) => existing.date === reservation.date);
    if (sameDate.some((existing) => existing.table === reservation.table)) {
      return Promise.resolve({ kind: "table_taken" });
    }
    if (sameDate.some((existing) => existing.cpf === reservation.cpf)) {
      return Promise.resolve({ kind: "cpf_taken" });
    }
    saved.push(reservation);
    return Promise.resolve({ kind: "created", reservation: { id: saved.length, ...reservation } });
  }
  return { saved, findTakenTables, insertReservation };
}

function occupyTables(repository: ReturnType<typeof createMemoryRepository>, tables: number[]): void {
  for (const table of tables) {
    repository.saved.push({ name: "Outra pessoa", cpf: `cpf-${String(table)}`, date: ANA.date, table });
  }
}

function buildDependencies(repository: ReservationRepository, totalTables = 10) {
  return { repository, totalTables, today: () => TODAY };
}

async function expectDomainError(promise: Promise<unknown>, code: string): Promise<void> {
  const error: unknown = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(DomainError);
  expect((error as DomainError).code).toBe(code);
}

test("reserva a mesa 1 quando tudo está livre", async () => {
  const reservation = await createReservation(ANA, buildDependencies(createMemoryRepository()));

  expect(reservation.table).toBe(1);
  expect(reservation.date).toBe(ANA.date);
});

test("pula as ocupadas: com 1 e 2 ocupadas, reserva a 3", async () => {
  const repository = createMemoryRepository();
  occupyTables(repository, [1, 2]);

  const reservation = await createReservation(ANA, buildDependencies(repository));

  expect(reservation.table).toBe(3);
});

test("com as 10 mesas ocupadas → DomainError SEM_MESA_DISPONIVEL", async () => {
  const repository = createMemoryRepository();
  occupyTables(repository, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);

  await expectDomainError(createReservation(ANA, buildDependencies(repository)), "SEM_MESA_DISPONIVEL");
});

test("CPF já reservado na data → CPF_JA_RESERVADO", async () => {
  const repository = createMemoryRepository();
  await createReservation(ANA, buildDependencies(repository));

  await expectDomainError(createReservation(ANA, buildDependencies(repository)), "CPF_JA_RESERVADO");
});

test("CPF com máscara e sem máscara são a mesma pessoa → CPF_JA_RESERVADO", async () => {
  const repository = createMemoryRepository();
  await createReservation({ ...ANA, cpf: "123.456.789-09" }, buildDependencies(repository));

  await expectDomainError(createReservation(ANA, buildDependencies(repository)), "CPF_JA_RESERVADO");
  expect(repository.saved[0]?.cpf).toBe("12345678909");
});

test("data de ontem → DATA_NO_PASSADO; data de hoje é aceita", async () => {
  const repository = createMemoryRepository();

  await expectDomainError(
    createReservation({ ...ANA, date: "2026-12-18" }, buildDependencies(repository)),
    "DATA_NO_PASSADO",
  );
  const reservation = await createReservation({ ...ANA, date: TODAY }, buildDependencies(repository));
  expect(reservation.date).toBe(TODAY);
});

test("corrida: findTakenTables diz livre, mas insert da mesa 1 dá table_taken → reserva a 2", async () => {
  const repository = createMemoryRepository();
  const racingRepository: ReservationRepository = {
    findTakenTables: async () => Promise.resolve([]),
    insertReservation: async (reservation) => {
      if (reservation.table === 1) {
        await repository.insertReservation({ ...reservation, cpf: BRUNO_CPF });
      }
      return repository.insertReservation(reservation);
    },
  };

  const reservation = await createReservation(ANA, buildDependencies(racingRepository));

  expect(reservation.table).toBe(2);
});

test("respeita totalTables: com totalTables 2 e mesas 1 e 2 ocupadas → SEM_MESA_DISPONIVEL", async () => {
  const repository = createMemoryRepository();
  occupyTables(repository, [1, 2]);

  await expectDomainError(createReservation(ANA, buildDependencies(repository, 2)), "SEM_MESA_DISPONIVEL");
});
