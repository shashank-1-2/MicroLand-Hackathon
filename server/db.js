import 'dotenv/config';
import pg from 'pg';

pg.types.setTypeParser(1082, (v) => v); // keep DATE as "YYYY-MM-DD"

export const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
export const q = async (sql, params) => (await pool.query(sql, params)).rows;

export async function tx(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}
