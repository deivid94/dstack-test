import { DomainError } from "../errors/domainError.ts";
import type { Reservation, ReservationRepository } from "../repositories/createReservationRepository.ts";
import { listFreeTables } from "./listFreeTables.ts";
import { normalizeCpf } from "./normalizeCpf.ts";

export interface ReservationRequest {
  name: string;
  cpf: string;
  date: string;
}

export interface ReservationDependencies {
  repository: ReservationRepository;
  totalTables: number;
  today: () => string;
}

export async function createReservation(
  request: ReservationRequest,
  dependencies: ReservationDependencies,
): Promise<Reservation> {
  // Datas YYYY-MM-DD comparam corretamente como texto.
  if (request.date < dependencies.today()) {
    throw new DomainError("DATA_NO_PASSADO", "A data da reserva não pode ser anterior a hoje.");
  }
  const { repository, totalTables } = dependencies;
  const takenTables = await repository.findTakenTables(request.date);
  const cpf = normalizeCpf(request.cpf);
  // Se outra pessoa pegar a mesa entre a consulta e o insert (corrida), tenta a próxima livre.
  for (const table of listFreeTables(totalTables, takenTables)) {
    const outcome = await repository.insertReservation({ name: request.name, cpf, date: request.date, table });
    if (outcome.kind === "created") {
      return outcome.reservation;
    }
    if (outcome.kind === "cpf_taken") {
      throw new DomainError("CPF_JA_RESERVADO", "Este CPF já tem uma reserva nesta data.");
    }
  }
  // Sem mesa livre: quem já tem reserva na data (lotada ou clique duplo na última mesa) precisa ouvir isso, não "sem mesa".
  if (await repository.hasReservationForCpf(request.date, cpf)) {
    throw new DomainError("CPF_JA_RESERVADO", "Este CPF já tem uma reserva nesta data.");
  }
  throw new DomainError("SEM_MESA_DISPONIVEL", "Não há mesas livres nesta data.");
}
