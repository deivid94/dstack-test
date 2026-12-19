import { Pool } from "pg";

// O pg emite "error" quando uma conexão ociosa cai (banco reiniciou). Sem listener, o Node derruba a API.
// O próprio pool descarta a conexão quebrada; aqui só registramos para quem opera o servidor.
function logIdleConnectionError(error: Error): void {
  console.error("Conexão ociosa com o PostgreSQL caiu; o pool vai abrir outra.", error);
}

export function createPool(connectionString: string): Pool {
  const pool = new Pool({ connectionString });
  pool.on("error", logIdleConnectionError);
  return pool;
}
