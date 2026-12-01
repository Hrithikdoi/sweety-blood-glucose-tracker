import fs from 'node:fs';
import pg from 'pg';

pg.types.setTypeParser(1082, (v) => v); // keep DATE columns as 'YYYY-MM-DD' strings (no timezone shifts)

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });

export async function initSchema() {
  await pool.query(fs.readFileSync(new URL('../schema.sql', import.meta.url), 'utf8'));
}
