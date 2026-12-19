// Template: middleware de erros para API com Express. Copiar para: src/middleware/error-handler.ts
// Regra do projeto: SEMPRE existe um middleware de erros. Ele é o ÚNICO lugar que responde a erros.
//   - Desenvolvimento (NODE_ENV=development): a resposta inclui a callstack, para depurar.
//   - Qualquer outro ambiente: a resposta NÃO inclui callstack. Só mensagem genérica + errorId.
//   - A callstack completa SEMPRE vai para o log do servidor, junto com o errorId.
// Registrar por último: app.use(errorHandler), depois de todas as rotas.
// Express 5 repassa erros de funções async para cá automaticamente. No Express 4, chame next(error).
import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { mapKnownError } from "./mapKnownError.ts";

function toError(error: unknown): Error {
  if (error instanceof Error) {
    return error;
  }

  return new Error(String(error));
}

function isDevelopment(): boolean {
  // Só expõe a callstack se NODE_ENV for exatamente "development".
  // Se a variável estiver ausente ou errada, o padrão é NÃO expor.
  return process.env.NODE_ENV === "development";
}

// 4 parâmetros: o Express só reconhece como middleware de erro se a função declarar os 4.
export function errorHandler(
  error: unknown,
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const knownError = mapKnownError(error);
  if (knownError && !response.headersSent) {
    response.status(knownError.status).json(knownError.body);
    return;
  }

  const appError = toError(error);

  // Se a resposta já começou a ser enviada, o Express precisa fechar a conexão.
  if (response.headersSent) {
    next(appError);
    return;
  }

  const errorId = randomUUID();
  console.error(`[${errorId}] ${request.method} ${request.originalUrl}`, appError);

  if (isDevelopment()) {
    response.status(500).json({ message: appError.message, errorId, stack: appError.stack });
    return;
  }

  response.status(500).json({ message: "Erro interno do servidor", errorId });
}
