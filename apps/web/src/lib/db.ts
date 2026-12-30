import { Pool } from "pg";

const globalForPg = globalThis as typeof globalThis & { spacegramPool?: Pool };

export function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is not configured");
  if (!globalForPg.spacegramPool) {
    globalForPg.spacegramPool = new Pool({
      connectionString,
      max: Number(process.env.DB_POOL_MAX ?? 10),
      ssl: process.env.DATABASE_SSL === "true" ? { rejectUnauthorized: true } : undefined,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 30000
    });
  }
  return globalForPg.spacegramPool;
}
