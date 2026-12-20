import test from 'node:test';
import assert from 'node:assert/strict';
import { migrate } from './fixture';
import { PGlite } from '@electric-sql/pglite';
import { GET } from '../app/api/[...path]/route';

test('protected route rejects missing bearer token before accessing services', async () => {
  const response = await GET(new Request('http://localhost/api/issues'), {
    params: Promise.resolve({ path: ['issues'] }),
  });
  assert.equal(response.status, 401);
});
test('migration enforces report idempotency and independent citizen confirmations', async () => {
  const db = new PGlite();
  try {
    await migrate(db);
    const citizen = crypto.randomUUID(),
      request = crypto.randomUUID();
    await db.query('insert into auth.users values($1)', [citizen]);
    const insert =
      "insert into civic.issues(author,request_id,assessment,location) values($1,$2,'{}','{}') returning id";
    const {
      rows: [issue],
    } = await db.query<{ id: string }>(insert, [citizen, request]);
    await assert.rejects(db.query(insert, [citizen, request]), /unique/);
    await db.query('insert into civic.confirmations values($1,$2)', [
      issue.id,
      citizen,
    ]);
    await assert.rejects(
      db.query('insert into civic.confirmations values($1,$2)', [
        issue.id,
        citizen,
      ]),
      /unique/,
    );
  } finally {
    await db.close();
  }
});
