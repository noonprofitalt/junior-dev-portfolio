import { neon } from '@neondatabase/serverless';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require';

const sql = neon(connectionString);

// Transient connection/restart errors safe to retry once
const TRANSIENT_ERROR_CODES = new Set([
  'ECONNRESET',
  'ETIMEDOUT',
  'ECONNREFUSED',
  '08006', // connection_failure
  '08001', // sqlclient_unable_to_establish_sqlconnection
  '57P01', // admin_shutdown
]);

function isTransientError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code;
  return Boolean(code && TRANSIENT_ERROR_CODES.has(code));
}

function isReadOnlyQuery(text: string): boolean {
  return /^\s*(SELECT|WITH|EXPLAIN|SHOW)\b/i.test(text);
}

export interface QueryOptions {
  /** Set true for idempotent writes (e.g., INSERT ... ON CONFLICT) that are safe to retry on transient failures. */
  idempotent?: boolean;
}

export async function initDatabase() {
  // Schema is already provisioned in Neon serverless PostgreSQL
  return;
}

export async function query<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
  options: QueryOptions = {}
) {
  const canRetry = isReadOnlyQuery(text) || Boolean(options.idempotent);
  const maxAttempts = canRetry ? 2 : 1;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    try {
      const rows = await sql.query(text, params);
      return { rows: rows as T[], rowCount: rows.length };
    } catch (err: unknown) {
      if (canRetry && attempt < maxAttempts - 1 && isTransientError(err)) {
        await new Promise((r) => setTimeout(r, 150));
        continue;
      }
      console.error('Neon database query error:', err);
      throw err;
    }
  }
  return { rows: [], rowCount: 0 };
}

const db = { query, initDatabase };
export default db;
