import { timingSafeEqual } from 'node:crypto';
import express from 'express';

const referencePattern = /^[A-Z][A-Z0-9-]{2,23}$/;

export function createApp(database, token) {
  if (!token) throw new Error('API_TOKEN is required');
  const expected = Buffer.from(`Bearer ${token}`);
  const app = express();
  app.disable('x-powered-by');
  app.get('/health/live', (_request, response) => response.json({ status: 'ok' }));
  app.get('/health/ready', async (_request, response) => {
    try {
      await database.query('SELECT 1 FROM intake_slips LIMIT 1');
      response.json({ status: 'ready' });
    } catch {
      response.status(503).json({ status: 'unavailable' });
    }
  });

  app.use('/slips', (request, response, next) => {
    const supplied = Buffer.from(request.get('authorization') ?? '');
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      return response.status(401).json({ error: 'unauthorized' });
    }
    next();
  });
  app.post('/slips', express.json({ limit: '2kb' }), async (request, response) => {
    const { reference, count } = request.body ?? {};
    if (typeof reference !== 'string' || !referencePattern.test(reference) ||
        !Number.isInteger(count) || count < 1 || count > 99) {
      return response.status(400).json({ error: 'invalid_slip' });
    }
    try {
      const result = await database.query(
        'INSERT INTO intake_slips(reference, count) VALUES ($1, $2) ON CONFLICT DO NOTHING RETURNING reference, count',
        [reference, count],
      );
      return result.rowCount === 1
        ? response.status(201).json(result.rows[0])
        : response.status(409).json({ error: 'duplicate_reference' });
    } catch {
      return response.status(503).json({ error: 'database_unavailable' });
    }
  });
  app.get('/slips/:reference', async (request, response) => {
    const { reference } = request.params;
    if (!referencePattern.test(reference)) {
      return response.status(400).json({ error: 'invalid_slip' });
    }
    try {
      const result = await database.query('SELECT reference, count FROM intake_slips WHERE reference = $1', [reference]);
      return result.rowCount === 1
        ? response.json(result.rows[0])
        : response.status(404).json({ error: 'not_found' });
    } catch {
      return response.status(503).json({ error: 'database_unavailable' });
    }
  });
  return app;
}
