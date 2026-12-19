export interface Environment {
  port: number;
  databaseUrl: string;
  totalTables: number;
  corsOrigin: string;
}

type EnvironmentVariables = Partial<Record<string, string>>;

function readRequiredVariable(env: EnvironmentVariables, name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`Variável de ambiente ${name} é obrigatória.`);
  }
  return value;
}

function readPositiveInteger(env: EnvironmentVariables, name: string, defaultValue: number): number {
  const text = env[name];
  if (text === undefined || text === "") {
    return defaultValue;
  }
  const value = Number(text);
  if (!Number.isInteger(value) || value < 1) {
    throw new Error(`Variável de ambiente ${name} deve ser um inteiro maior ou igual a 1 (recebido: "${text}").`);
  }
  return value;
}

export function readEnvironment(env: EnvironmentVariables): Environment {
  const environment = {
    port: readPositiveInteger(env, "PORT", 3000),
    databaseUrl: readRequiredVariable(env, "DATABASE_URL"),
    totalTables: readPositiveInteger(env, "TOTAL_MESAS", 10),
    corsOrigin: readRequiredVariable(env, "CORS_ORIGIN"),
  };
  return environment;
}
