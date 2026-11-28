import pg from 'pg';
import { createApp } from './app.js';

const port = Number(process.env.PORT ?? '3216');
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be a valid listener port');
}
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error('DATABASE_URL is required');
if (!process.env.API_TOKEN) throw new Error('API_TOKEN is required');

const pool = new pg.Pool({ connectionString: databaseUrl, max: 4, connectionTimeoutMillis: 2000 });
pool.on('error', () => {});
const server = createApp(pool, process.env.API_TOKEN).listen(port, '0.0.0.0');
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => server.close(() => void pool.end()));
}
