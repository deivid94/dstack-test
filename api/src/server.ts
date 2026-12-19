import { createApp } from "./app.ts";
import { readEnvironment } from "./config/readEnvironment.ts";
import { applyMigrations } from "./db/applyMigrations.ts";
import { createPool } from "./db/createPool.ts";
import { createReservationRepository } from "./repositories/createReservationRepository.ts";
import { getTodayInSaoPaulo } from "./services/getTodayInSaoPaulo.ts";

// Ponto de entrada: se algo falhar aqui (ambiente inválido, banco fora), o processo cai com a mensagem do erro.
async function startServer(): Promise<void> {
  const environment = readEnvironment(process.env);
  const pool = createPool(environment.databaseUrl);
  await applyMigrations(pool);
  const dependencies = {
    repository: createReservationRepository(pool),
    totalTables: environment.totalTables,
    today: () => getTodayInSaoPaulo(new Date()),
  };
  const reservationApp = createApp(dependencies, environment.corsOrigin);
  reservationApp.listen(environment.port, (error?: Error) => {
    if (error) {
      throw error;
    }
    console.log(`API de reservas ouvindo na porta ${String(environment.port)}`);
  });
}

await startServer();
