import assert from 'node:assert/strict';
import test from 'node:test';
import { sessionStorage } from '../src/auth/storage';

test('round-trips a large session and clears stale chunks on replacement and sign-out', async () => {
  const values = new Map<string, string>();
  const storage = sessionStorage({
    getItemAsync: async (key) => values.get(key) ?? null,
    setItemAsync: async (key, value) => {
      values.set(key, value);
    },
    deleteItemAsync: async (key) => {
      values.delete(key);
    },
  });
  const session = JSON.stringify({ token: 'x'.repeat(6500), name: 'दिल्ली' });
  await storage.setItem('session', session);
  assert.equal(await storage.getItem('session'), session);
  await storage.setItem('session', 'refreshed');
  assert.equal(await storage.getItem('session'), 'refreshed');
  assert.equal(values.size, 2);
  await storage.removeItem('session');
  assert.equal(await storage.getItem('session'), null);
  assert.equal(values.size, 0);
});

test('interrupted refresh retains the prior session and legacy chunk keys migrate', async () => {
  const values = new Map([
    ['key', '1'],
    ['key.0', 'legacy'],
  ]);
  const storage = sessionStorage({
    getItemAsync: async (key) => values.get(key) ?? null,
    setItemAsync: async (key, value) => {
      if (key === 'key.a.1') throw Error('write interrupted');
      values.set(key, value);
    },
    deleteItemAsync: async (key) => {
      values.delete(key);
    },
  });
  await assert.rejects(storage.setItem('key', 'x'.repeat(800)), /interrupted/);
  assert.equal(await storage.getItem('key'), 'legacy');
  await storage.setItem('key', 'new');
  assert.equal(await storage.getItem('key'), 'new');
  assert.equal(values.has('key.0'), false);
});
