// Pakai: npm run db:setup   (membuat/menyesuaikan tabel; aman dijalankan berulang)
import { readFileSync } from 'node:fs';
import { createPool } from './_db.mjs';

const pool = createPool();
await pool.query(readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8'));
console.log('Skema database siap.');
await pool.end();
