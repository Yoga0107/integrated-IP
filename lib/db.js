import 'server-only';
import { Pool } from 'pg';

function create() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL belum diisi');
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.delete('sslmode'); // SSL diatur lewat DATABASE_SSL
  return new Pool({
    connectionString: url.toString(),
    ssl: process.env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: false },
    max: 3,
    idleTimeoutMillis: 10_000,
  });
}

// Satu pool per instance serverless (juga bertahan saat hot reload dev)
const g = globalThis;
export const getPool = () => (g.__ipisPool ??= create());
export const query = (text, params) => getPool().query(text, params);

export async function withTransaction(fn) {
  const client = await getPool().connect();
  try {
    await client.query('begin');
    const result = await fn(client);
    await client.query('commit');
    return result;
  } catch (e) {
    try { await client.query('rollback'); } catch {}
    throw e;
  } finally {
    client.release();
  }
}
