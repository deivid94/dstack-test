import { describeReservationError, GENERIC_ERROR_MESSAGE } from "./describeReservationError.ts";

export type ReservationOutcome = { success: true; table: number; date: string } | { success: false; message: string };

export interface ReservationForm {
  name: string;
  cpf: string;
  date: string;
}

interface ReservationResponseBody {
  mesa?: number;
  "data"?: string;
  code?: string;
}

const FAILED_OUTCOME: ReservationOutcome = { success: false, message: GENERIC_ERROR_MESSAGE };

async function readResponseBody(response: Response): Promise<ReservationResponseBody> {
  const responseText = await response.text();
  try {
    const responseBody = JSON.parse(responseText) as ReservationResponseBody;
    return responseBody;
  } catch (error) {
    // Resposta sem JSON (proxy, 502...): a tela mostra a mensagem genérica.
    console.error("Resposta da API não é JSON", error);
    const emptyBody: ReservationResponseBody = {};
    return emptyBody;
  }
}

function toOutcome(status: number, responseBody: ReservationResponseBody): ReservationOutcome {
  if (status === 201 && responseBody.mesa !== undefined && responseBody.data !== undefined) {
    const createdOutcome: ReservationOutcome = { success: true, table: responseBody.mesa, date: responseBody.data };
    return createdOutcome;
  }
  const errorOutcome: ReservationOutcome = { success: false, message: describeReservationError(responseBody.code ?? "") };
  return errorOutcome;
}

// Nunca lança: qualquer falha vira { success: false, message } para a tela mostrar.
export async function requestReservation(form: ReservationForm, apiUrl: string): Promise<ReservationOutcome> {
  const requestBody = JSON.stringify({ nome: form.name, cpf: form.cpf, "data": form.date });
  try {
    const response = await fetch(`${apiUrl}/reservas`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: requestBody,
    });
    const responseBody = await readResponseBody(response);
    const outcome = toOutcome(response.status, responseBody);
    return outcome;
  } catch (error) {
    console.error("Falha ao chamar a API de reservas", error);
    return FAILED_OUTCOME;
  }
}
