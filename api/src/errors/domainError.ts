export type DomainErrorCode = "DADOS_INVALIDOS" | "DATA_NO_PASSADO" | "CPF_JA_RESERVADO" | "SEM_MESA_DISPONIVEL";

// Erro de regra de negócio: o error-handler traduz o code em status HTTP.
export class DomainError extends Error {
  readonly code: DomainErrorCode;

  constructor(code: DomainErrorCode, message: string) {
    super(message);
    this.name = "DomainError";
    this.code = code;
  }
}
