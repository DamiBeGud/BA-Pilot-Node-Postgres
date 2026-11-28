import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import pg from 'pg';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');
const pool = new pg.Pool({ connectionString: databaseUrl, max: 1, connectionTimeoutMillis: 2000 });
try {
  const name = '001_create_intake_slips.sql';
  const sql = await readFile(new URL(`../migrations/${name}`, import.meta.url), 'utf8');
  const digest = createHash('sha256').update(sql).digest('hex');
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(3216)');
    await client.query('CREATE TABLE IF NOT EXISTS intake_migrations (version text PRIMARY KEY, digest text NOT NULL)');
    const previous = await client.query('SELECT digest FROM intake_migrations WHERE version = $1', [name]);
    if (previous.rowCount === 0) {
      await client.query(sql);
      await client.query('INSERT INTO intake_migrations(version, digest) VALUES ($1, $2)', [name, digest]);
    } else if (previous.rows[0].digest !== digest) {
      throw new Error('migration checksum changed');
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
} catch {
  console.error('Native migration failed');
  process.exitCode = 1;
} finally {
  await pool.end();
}
