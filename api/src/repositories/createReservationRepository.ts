import { DatabaseError, type Pool } from "pg";

export interface Reservation { id: number; name: string; cpf: string; date: string; table: number }
export type NewReservation = Omit<Reservation, "id">;
export type InsertOutcome =
  | { kind: "created"; reservation: Reservation }
  | { kind: "table_taken" }
  | { kind: "cpf_taken" };
export interface ReservationRepository {
  findTakenTables(date: string): Promise<number[]>;
  insertReservation(reservation: NewReservation): Promise<InsertOutcome>;
}

interface ReservationRow { id: number; nome: string; cpf: string; dia: string; mesa: number }

const UNIQUE_VIOLATION = "23505";

// A data volta como texto para não ser convertida no fuso do servidor.
const INSERT_SQL = `insert into reservas (nome, cpf, data, mesa) values ($1, $2, $3, $4)
  returning id, nome, cpf, to_char(data, 'YYYY-MM-DD') as dia, mesa`;

const OUTCOME_BY_CONSTRAINT: Record<string, InsertOutcome> = {
  reservas_data_mesa_key: { kind: "table_taken" },
  reservas_data_cpf_key: { kind: "cpf_taken" },
};

function toReservation(row: ReservationRow): Reservation {
  const reservation = { id: row.id, name: row.nome, cpf: row.cpf, date: row.dia, table: row.mesa };
  return reservation;
}

function findConflictOutcome(error: unknown): InsertOutcome | undefined {
  if (!(error instanceof DatabaseError) || error.code !== UNIQUE_VIOLATION) {
    return undefined;
  }
  const conflictOutcome = OUTCOME_BY_CONSTRAINT[error.constraint ?? ""];
  return conflictOutcome;
}

export function createReservationRepository(pool: Pool): ReservationRepository {
  async function findTakenTables(date: string): Promise<number[]> {
    const takenRows = await pool.query<{ mesa: number }>("select mesa from reservas where data = $1 order by mesa", [date]);
    const takenTables = takenRows.rows.map((row) => row.mesa);
    return takenTables;
  }

  async function insertReservation(reservation: NewReservation): Promise<InsertOutcome> {
    const values = [reservation.name, reservation.cpf, reservation.date, reservation.table];
    try {
      const insertedRows = await pool.query<ReservationRow>(INSERT_SQL, values);
      const insertedRow = insertedRows.rows[0];
      if (!insertedRow) {
        throw new Error("Insert em reservas não devolveu a linha criada.");
      }
      const createdOutcome: InsertOutcome = { kind: "created", reservation: toReservation(insertedRow) };
      return createdOutcome;
    } catch (error) {
      const conflictOutcome = findConflictOutcome(error);
      if (!conflictOutcome) {
        throw error;
      }
      return conflictOutcome;
    }
  }

  const reservationRepository = { findTakenTables, insertReservation };
  return reservationRepository;
}
