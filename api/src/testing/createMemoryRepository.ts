import type {
  InsertOutcome,
  NewReservation,
  ReservationRepository,
} from "../repositories/createReservationRepository.ts";

export interface MemoryRepository extends ReservationRepository {
  saved: NewReservation[];
}

// Só para testes: repository em memória que respeita UNIQUE (data, mesa) e UNIQUE (data, cpf).
export function createMemoryRepository(): MemoryRepository {
  const saved: NewReservation[] = [];

  async function findTakenTables(date: string): Promise<number[]> {
    const sameDate = saved.filter((reservation) => reservation.date === date);
    const takenTables = sameDate.map((reservation) => reservation.table).sort((first, second) => first - second);
    return Promise.resolve(takenTables);
  }

  async function insertReservation(reservation: NewReservation): Promise<InsertOutcome> {
    const sameDate = saved.filter((existing) => existing.date === reservation.date);
    if (sameDate.some((existing) => existing.table === reservation.table)) {
      const tableTaken: InsertOutcome = { kind: "table_taken" };
      return Promise.resolve(tableTaken);
    }
    if (sameDate.some((existing) => existing.cpf === reservation.cpf)) {
      const cpfTaken: InsertOutcome = { kind: "cpf_taken" };
      return Promise.resolve(cpfTaken);
    }
    saved.push(reservation);
    const created: InsertOutcome = { kind: "created", reservation: { id: saved.length, ...reservation } };
    return Promise.resolve(created);
  }

  async function hasReservationForCpf(date: string, cpf: string): Promise<boolean> {
    const hasReservation = saved.some((existing) => existing.date === date && existing.cpf === cpf);
    return Promise.resolve(hasReservation);
  }

  const memoryRepository = { saved, findTakenTables, insertReservation, hasReservationForCpf };
  return memoryRepository;
}
