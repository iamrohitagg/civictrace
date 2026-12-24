import test from 'node:test';
import assert from 'node:assert/strict';
import worker from '../worker';

test('Worker routes health, authentication, preflight and job authorization', async () => {
  process.env.DATABASE_URL = 'postgres://postgres@127.0.0.1/test';
  const call = (path: string, method = 'GET') =>
    worker.fetch(new Request('https://example.test' + path, { method }));
  assert.equal((await call('/health')).status, 200);
  assert.equal((await call('/api/home')).status, 401);
  assert.equal((await call('/api/issues', 'POST')).status, 401);
  assert.equal((await call('/api/home', 'OPTIONS')).status, 204);
  assert.equal((await call('/api/jobs/notifications', 'POST')).status, 401);
  assert.equal((await call('/api/home', 'DELETE')).status, 405);
  assert.equal((await call('/')).status, 404);
});
