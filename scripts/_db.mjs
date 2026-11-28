import pg from 'pg';

export function createPool() {
  if (!process.env.DATABASE_URL) { console.error('DATABASE_URL belum diisi di .env.local'); process.exit(1); }
  const url = new URL(process.env.DATABASE_URL);
  url.searchParams.delete('sslmode');
  return new pg.Pool({
    connectionString: url.toString(),
    ssl: process.env.DATABASE_SSL === 'disable' ? false : { rejectUnauthorized: false },
    max: 1,
  });
}
