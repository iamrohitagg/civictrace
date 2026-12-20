import assert from 'node:assert/strict';
import test from 'node:test';
import { z } from 'zod';
import { createApi } from '../src/api/client';

test('sends authenticated JSON and forwards cancellation', async () => {
  const signal = new AbortController().signal;
  const api = createApi(
    'https://example.test/',
    async () => 'token',
    async (url, options) => {
      assert.equal(url, 'https://example.test/api/issues');
      assert.equal(options?.signal, signal);
      assert.equal(options?.method, 'POST');
      assert.equal(
        new Headers(options?.headers).get('Authorization'),
        'Bearer token',
      );
      assert.equal(options?.body, '{"title":"Road damage"}');
      return Response.json({ id: 'case-1' });
    },
  );
  assert.deepEqual(
    await api('/api/issues', z.object({ id: z.string() }), {
      body: { title: 'Road damage' },
      signal,
    }),
    { id: 'case-1' },
  );
});

test('blocks unauthenticated requests and rejects malformed responses', async () => {
  const anonymous = createApi(
    'https://example.test',
    async () => undefined,
    async () => assert.fail('Unexpected request'),
  );
  await assert.rejects(anonymous('/api/issues', z.string()), { status: 401 });
  const api = createApi(
    'https://example.test',
    async () => 'token',
    async () => Response.json({ items: 4 }),
  );
  await assert.rejects(
    api('/api/issues', z.object({ items: z.array(z.string()) })),
    /unexpected response/,
  );
});
