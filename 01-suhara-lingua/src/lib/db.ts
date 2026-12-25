import { neon } from '@neondatabase/serverless';

const connectionString =
  process.env.DATABASE_URL ||
  'postgresql://USER:PASSWORD@HOST/DATABASE?sslmode=require';

const sql = neon(connectionString);

export async function initDatabase() {
  // Schema is already provisioned in Neon serverless PostgreSQL
  return;
}

export async function query<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const rows = await sql.query(text, params);
      return { rows: rows as T[], rowCount: rows.length };
    } catch (err: unknown) {
      if (attempt === 0) {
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
