import { z } from "zod";
import type { ReservationRequest } from "../services/createReservation.ts";
import { isCalendarDate } from "../services/isCalendarDate.ts";
import { isValidCpf } from "../services/isValidCpf.ts";

const RESERVATION_BODY_SCHEMA = z.object({
  nome: z.string().trim().min(1, "Informe o nome."),
  cpf: z.string().refine(isValidCpf, "CPF inválido."),
  "data": z.string().refine(isCalendarDate, "Data inválida. Use YYYY-MM-DD."),
});

// Lança ZodError se o corpo for inválido; o error-handler responde 400 DADOS_INVALIDOS.
export function parseReservationBody(body: unknown): ReservationRequest {
  const reservationBody = RESERVATION_BODY_SCHEMA.parse(body);
  const reservationRequest = { name: reservationBody.nome, cpf: reservationBody.cpf, date: reservationBody.data };
  return reservationRequest;
}
