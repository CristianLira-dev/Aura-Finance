import postgres from "postgres";

let sqlClient;

function getConnectionString() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL não está configurada.");
  }
  return connectionString;
}

/**
 * Retorna um pool PostgreSQL reutilizável. Todas as rotas persistentes devem
 * obter a conexão por esta função, em vez de criar clientes por requisição.
 */
export function getDb() {
  if (!sqlClient) {
    sqlClient = postgres(getConnectionString(), {
      max: Number(process.env.DB_POOL_MAX || 10),
      idle_timeout: Number(process.env.DB_IDLE_TIMEOUT_SECONDS || 20),
      connect_timeout: Number(process.env.DB_CONNECT_TIMEOUT_SECONDS || 10),
      ssl: process.env.DATABASE_SSL === "false" ? false : "require",
      transform: {
        undefined: null,
      },
    });
  }

  return sqlClient;
}

export async function verifyDatabaseConnection() {
  const sql = getDb();
  await sql`SELECT 1 AS connected`;
}

export async function closeDatabaseConnection() {
  if (sqlClient) {
    await sqlClient.end({ timeout: 5 });
    sqlClient = undefined;
  }
}
