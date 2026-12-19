import type { NextFunction, Request, RequestHandler, Response } from "express";

// CORS mínimo para o site chamar a API (sem o pacote cors): uma origem, só POST com JSON.
export function createAllowSiteOrigin(origin: string): RequestHandler {
  function allowSiteOrigin(request: Request, response: Response, next: NextFunction): void {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader("Access-Control-Allow-Methods", "POST");
    response.setHeader("Access-Control-Allow-Headers", "Content-Type");
    if (request.method === "OPTIONS") {
      response.sendStatus(204);
      return;
    }
    next();
  }
  return allowSiteOrigin;
}
