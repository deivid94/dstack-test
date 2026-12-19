import { expect, test } from "vitest";
import { describeReservationError } from "./describeReservationError.ts";

test.each([
  ["CPF_JA_RESERVADO", "Este CPF já tem uma reserva nesta data."],
  ["SEM_MESA_DISPONIVEL", "Não há mesas livres nesta data."],
  ["DATA_NO_PASSADO", "Escolha uma data a partir de hoje."],
  ["DADOS_INVALIDOS", "Confira nome, CPF e data."],
  ["XYZ", "Não foi possível reservar agora. Tente novamente."],
])("%s → mensagem em português", (code, message) => {
  expect(describeReservationError(code)).toBe(message);
});
