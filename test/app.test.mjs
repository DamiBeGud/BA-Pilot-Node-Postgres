import assert from 'node:assert/strict';
import { once } from 'node:events';
import test from 'node:test';
import { createApp } from '../src/app.js';

test('liveness stays public and unauthorized requests stop before querying', async () => {
  const database = { query: () => assert.fail('no database call expected') };
  const server = createApp(database, 'synthetic-test-credential').listen(0, '127.0.0.1');
  try {
    await once(server, 'listening');
    const base = `http://127.0.0.1:${server.address().port}`;
    const result = await fetch(`${base}/health/live`);
    assert.equal(result.status, 200);
    assert.deepEqual(await result.json(), { status: 'ok' });
    assert.equal((await fetch(`${base}/slips/SLIP-1`)).status, 401);
    assert.equal((await fetch(`${base}/slips/SLIP-1`, {
      headers: { authorization: 'Bearer incorrect' },
    })).status, 401);
    assert.equal((await fetch(`${base}/slips`, {
      method: 'POST',
      headers: { authorization: 'Bearer synthetic-test-credential', 'content-type': 'application/json' },
      body: JSON.stringify({ reference: 'SLIP-1', count: 0 }),
    })).status, 400);
  } finally {
    server.closeAllConnections();
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
