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

// express.json() marca o erro de JSON malformado com type "entity.parse.failed".
function isJsonParseError(error: unknown): boolean {
  const isParseError = error instanceof Error && "type" in error && error.type === "entity.parse.failed";
  return isParseError;
}

export function mapKnownError(error: unknown): KnownErrorResponse | undefined {
  if (error instanceof DomainError) {
    const domainResponse = { status: STATUS_BY_CODE[error.code], body: { code: error.code, message: error.message } };
    return domainResponse;
  }
  if (error instanceof ZodError || isJsonParseError(error)) {
    return INVALID_DATA_RESPONSE;
  }
  return undefined;
}
