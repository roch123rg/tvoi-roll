import pg from 'pg';
import 'dotenv/config';
import fs from 'fs';
import path from 'path';

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('railway') ? { rejectUnauthorized: false } : undefined,
});

export async function initDb() {
  const sql = fs.readFileSync(path.join(process.cwd(), 'src', 'schema.sql'), 'utf8');
  await pool.query(sql);
  console.log('БД инициализирована');
}
