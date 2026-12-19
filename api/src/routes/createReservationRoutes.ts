import { Router, type RequestHandler } from "express";

export function createReservationRoutes(postReservation: RequestHandler): Router {
  const reservationRoutes = Router();
  reservationRoutes.post("/reservas", postReservation);
  return reservationRoutes;
}
