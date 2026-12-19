export const GENERIC_ERROR_MESSAGE = "Não foi possível reservar agora. Tente novamente.";

const MESSAGE_BY_CODE: Partial<Record<string, string>> = {
  CPF_JA_RESERVADO: "Este CPF já tem uma reserva nesta data.",
  SEM_MESA_DISPONIVEL: "Não há mesas livres nesta data.",
  DATA_NO_PASSADO: "Escolha uma data a partir de hoje.",
  DADOS_INVALIDOS: "Confira nome, CPF e data.",
};

export function describeReservationError(code: string): string {
  const errorMessage = MESSAGE_BY_CODE[code] ?? GENERIC_ERROR_MESSAGE;
  return errorMessage;
}
