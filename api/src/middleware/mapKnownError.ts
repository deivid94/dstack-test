import { ZodError } from "zod";
import { DomainError, type DomainErrorCode } from "../errors/domainError.ts";

export interface KnownErrorResponse {
  status: number;
  body: { code: DomainErrorCode; message: string };
}

const STATUS_BY_CODE: Record<DomainErrorCode, number> = {
  DADOS_INVALIDOS: 400,
  DATA_NO_PASSADO: 400,
  CPF_JA_RESERVADO: 409,
  SEM_MESA_DISPONIVEL: 409,
};

const INVALID_DATA_RESPONSE: KnownErrorResponse = {
  status: 400,
  body: { code: "DADOS_INVALIDOS", message: "Dados inválidos: confira nome, CPF e data." },
};

// Erros do express.json() (JSON malformado, corpo grande demais, charset/encoding inválido) trazem
// status 4xx e expose: true. São culpa de quem enviou, não do servidor.
function isRequestBodyError(error: unknown): boolean {
  if (!(error instanceof Error) || !("expose" in error) || !("status" in error)) {
    return false;
  }
  const isClientError = error.expose === true && typeof error.status === "number" && error.status < 500;
  return isClientError;
}

export function mapKnownError(error: unknown): KnownErrorResponse | undefined {
  if (error instanceof DomainError) {
    const domainResponse = { status: STATUS_BY_CODE[error.code], body: { code: error.code, message: error.message } };
    return domainResponse;
  }
  if (error instanceof ZodError || isRequestBodyError(error)) {
    return INVALID_DATA_RESPONSE;
  }
  return undefined;
}
