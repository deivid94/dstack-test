import type { Request, RequestHandler, Response } from "express";
import { createReservation, type ReservationDependencies } from "../services/createReservation.ts";
import { parseReservationBody } from "./parseReservationBody.ts";

export function createPostReservation(dependencies: ReservationDependencies): RequestHandler {
  async function postReservation(request: Request, response: Response): Promise<void> {
    const reservationRequest = parseReservationBody(request.body);
    const reservation = await createReservation(reservationRequest, dependencies);
    const reservationBody = { id: reservation.id, mesa: reservation.table, "data": reservation.date };
    response.status(201).json(reservationBody);
  }
  return postReservation;
}
