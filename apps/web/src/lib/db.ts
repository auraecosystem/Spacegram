import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & {
  spacegramPool?: Pool;
  spacegramRealtimePool?: Pool;
};

function connectionOptions(max: number) {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured");
  return {
    connectionString,
    max,
    ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
    connectionTimeoutMillis: 5000,
    idleTimeoutMillis: 30000
  };
}

/** Short-lived API queries use the primary application pool. */
export function database() {
  if (!globalForPg.spacegramPool) {
    globalForPg.spacegramPool = new Pool(connectionOptions(Number(process.env.DB_POOL_MAX ?? 10)));
  }
  return globalForPg.spacegramPool;
}

/**
 * Long-lived LISTEN connections must not exhaust the API query pool.
 * Size this pool against expected concurrent SSE subscribers and PostgreSQL's
 * connection limit; each active channel stream occupies one connection.
 */
export function realtimeDatabase() {
  if (!globalForPg.spacegramRealtimePool) {
    globalForPg.spacegramRealtimePool = new Pool(connectionOptions(Number(process.env.REALTIME_POOL_MAX ?? 20)));
  }
  return globalForPg.spacegramRealtimePool;
}
