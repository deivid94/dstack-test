import express, { type Express } from "express";
import { createPostReservation } from "./controllers/createPostReservation.ts";
import { createAllowSiteOrigin } from "./middleware/createAllowSiteOrigin.ts";
import { errorHandler } from "./middleware/error-handler.ts";
import { createReservationRoutes } from "./routes/createReservationRoutes.ts";
import type { ReservationDependencies } from "./services/createReservation.ts";

export function createApp(dependencies: ReservationDependencies, corsOrigin: string): Express {
  const reservationApp = express();
  reservationApp.use(createAllowSiteOrigin(corsOrigin));
  reservationApp.use(express.json());
  const postReservation = createPostReservation(dependencies);
  reservationApp.use(createReservationRoutes(postReservation));
  // Registrado por último: é o único lugar que responde a erros.
  reservationApp.use(errorHandler);
  return reservationApp;
}
