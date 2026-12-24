import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import * as c from '@civictrace/contracts';
import { route } from '../src/routes';
import { database } from '../src/context';
import { POST as deliver } from '../app/api/jobs/notifications/route';
import { migrate } from './fixture';

test('three citizens report, contribute, record a reference, verify and dispute a repair', async () => {
  const pg = new PGlite();
  await migrate(pg);
  const server = new PGLiteSocketServer({
    db: pg,
    host: '127.0.0.1',
    port: 0,
    maxConnections: 8,
  });
  await server.start();
  Object.assign(process.env, { NODE_ENV: 'test' });
  process.env.DATABASE_URL =
    'postgres://postgres@' + server.getServerConn() + '/postgres';
  process.env.SUPABASE_URL = 'https://project.example.test';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'fixture-key';

  const users = Array.from({ length: 3 }, () => crypto.randomUUID());
  for (const id of users)
    await pg.query('insert into auth.users values($1)', [id]);
  const assessment: c.Assessment = {
    title: 'Footpath collapsed',
    severity: 'High',
    category: 'Damaged footpath',
    department: 'Municipal works',
    impact: 'Trip hazard',
    confidence: 0.9,
    description: 'A broken slab crosses the walkway.',
  };
  const location = {
    latitude: 28.6,
    longitude: 77.2,
    accuracy: 4,
    address: 'Test road',
  };
  const photo = (user: number) => ({
    path: users[user] + '/' + crypto.randomUUID() + '.jpg',
    timestamp: new Date().toISOString(),
  });
  const original = global.fetch;
  let caseId = '';
  const signingBatches: string[][] = [];
  global.fetch = async (url, options) => {
    const path = String(url);
    if (path.endsWith('/auth/v1/user'))
      return Response.json({
        id: new Headers(options?.headers).get('authorization')!.slice(7),
        aud: 'authenticated',
        user_metadata: {},
      });
    if (path.includes('/object/info/'))
      return Response.json({ metadata: { mimetype: 'image/jpeg' } });
    if (path.includes('/object/sign/')) {
      const { paths } = JSON.parse(String(options?.body)) as {
        paths: string[];
      };
      signingBatches.push(paths);
      return Response.json(
        paths.map((path) => ({
          path,
          signedURL: '/object/sign/private/' + path + '?token=test',
        })),
      );
    }
    if (path.includes('exp.host'))
      return Response.json({
        data: JSON.parse(String(options?.body)).map(() => ({ status: 'ok' })),
      });
    throw Error('Unexpected fixture transport ' + path);
  };
  const call = (path: string, user = 0, body?: unknown, search = '') =>
    route(
      new Request('http://localhost/api/' + path + search, {
        method: body === undefined ? 'GET' : 'POST',
        headers: { Authorization: 'Bearer ' + users[user] },
        body: body === undefined ? undefined : JSON.stringify(body),
      }),
      path.split('/'),
    );
  try {
    const input = {
      location,
      photos: [
        {
          ...photo(0),
          source: 'gallery',
          capturedAt: '2020-01-01T12:00:00.000Z',
          gps: { latitude: 28, longitude: 77 },
        },
      ],
      description: '',
      assessment,
      requestId: crypto.randomUUID(),
    };
    const draft = c.assessment.parse(
      await call('issues/draft', 0, { ...input, description: 'फुटपाथ टूटा है' }),
    );
    assert.equal(draft.category, 'Damaged footpath');
    assert.equal(draft.confidence, undefined);
    assert.equal(
      c.assessment.parse(await call('ai/analyze-issue', 0, input)).category,
      'Other',
    );
    await assert.rejects(
      call('issues', 0, {
        ...input,
        photos: [{ ...photo(0), timestamp: '2099-01-01T00:00:00.000Z' }],
      }),
      /future/,
    );
    caseId = c.resultId.parse(await call('issues', 0, input)).id;
    assert.equal(c.resultId.parse(await call('issues', 0, input)).id, caseId);
    const base = 'issues/' + caseId;
    // The location filter must change both counts and rendered case lists.
    const distant = c.stats.parse(
      await call('home', 0, undefined, '?lat=28.7&lon=77.2'),
    );
    assert.equal(distant.open, 0);
    assert.deepEqual(distant.recent, []);
    assert.deepEqual(distant.activity, []);
    assert.equal(c.stats.parse(await call('home')).recent[0].id, caseId);
    const originalPhoto = c.detail.parse(await call(base)).evidence[0];
    assert.equal(originalPhoto.source, 'gallery');
    assert.equal(originalPhoto.capturedAt, input.photos[0].capturedAt);
    assert.deepEqual(originalPhoto.gps, input.photos[0].gps);
    await assert.rejects(
      call(base + '/evidence', 1, {
        photos: [{ ...photo(1), capturedAt: '2099-01-01T00:00:00.000Z' }],
      }),
      /future/,
    );
    assert.equal(
      c.matches.parse(await call('issues/find-duplicates', 1, input))[0].issue
        .id,
      caseId,
    );
    assert.equal(
      c.stats.parse(await call('home', 0, undefined, '?lat=28.6&lon=77.2'))
        .open,
      1,
    );
    assert.equal(
      c.page.parse(await call('issues', 0, undefined, '?bounds=77,28,78,29'))
        .items.length,
      1,
    );
    await assert.rejects(
      call(base + '/evidence', 1, { photos: input.photos }),
      /your own/,
    );
    await call('devices/register', 0, {
      token: 'ExpoPushToken[fixture]',
      enabled: true,
    });
    const support = { photos: [photo(1)] };
    await call(base + '/evidence', 1, support);
    await call(base + '/evidence', 1, support);
    const mixed = { photos: [...support.photos, photo(1)] };
    await call(base + '/evidence', 1, mixed);
    await call(base + '/evidence', 1, mixed);
    await call(base + '/confirm', 1, {});
    await call(base + '/confirm', 1, {});
    await assert.rejects(
      call(base + '/escalate', 0, { language: 'en' }),
      /submitted/,
    );
    const beforeDraft = await call('notifications', 0);
    await call(base + '/complaints', 1, { language: 'en' });
    assert.deepEqual(await call('notifications', 0), beforeDraft);
    const comp = c.resultId.parse(
      await call(base + '/complaints', 0, { language: 'hi' }),
    );
    await call(base + '/complaints/' + comp.id + '/submit', 0, {
      reference: 'REF-1',
    });
    assert.equal(
      c.page.parse(await call('issues', 0, undefined, '?scope=complaints'))
        .items.length,
      1,
    );
    await call(base + '/escalate', 0, { language: 'en' });
    const sql = database();
    await sql`update civic.issues set updated=now()-interval '15 days' where id=${caseId}`;
    process.env.CRON_SECRET = 'fixture-worker';
    const delivery = await deliver(
      new Request('http://localhost/api/jobs/notifications', {
        method: 'POST',
        headers: { Authorization: 'Bearer fixture-worker' },
      }),
    );
    assert.ok((await delivery.json()).sent > 0);
    await call(base + '/verify-resolution', 0, { photos: [photo(0)] });
    const d = c.detail.parse(await call(base, 1));
    assert.equal(d.review?.outcome, 'Awaiting citizen review');
    assert.equal(d.review?.confidence, undefined);
    assert.equal(d.supporters, 2);
    assert.equal(d.evidence.filter((e) => e.kind === 'Supporting').length, 2);
    assert.ok(d.complaints.some((item) => item.reference === 'REF-1'));
    const body = { reviewId: d.review!.id, decision: 'verify' };
    await assert.rejects(
      call(base + '/resolution-vote', 0, body),
      /independent/,
    );
    await call(base + '/resolution-vote', 1, body);
    await call(base + '/resolution-vote', 1, body);
    const pending = c.detail.parse(await call(base));
    assert.equal(pending.status, 'Resolution reported');
    assert.equal(pending.votes.verify, 1);
    await call(base + '/resolution-vote', 2, { ...body, decision: 'dispute' });
    const split = c.detail.parse(await call(base, 2));
    assert.equal(split.status, 'Resolution reported');
    assert.equal(split.votes.mine, 'dispute');
    assert.equal(split.votes.dispute, 1);
    assert.equal(split.votes.verify, 1);
    // Changing one vote replaces it. Stale proposals must never accept votes.
    await assert.rejects(
      call(base + '/resolution-vote', 2, {
        ...body,
        reviewId: crypto.randomUUID(),
      }),
      /Refresh the latest assessment/,
    );
    await assert.rejects(
      call(base + '/resolution-vote', 0, { ...body, decision: 'dispute' }),
      /independent/,
    );
    await call(base + '/resolution-vote', 2, body);
    assert.equal(c.detail.parse(await call(base)).status, 'Community verified');
    await assert.rejects(
      call(base + '/verify-resolution', 1, { photos: [photo(1)] }),
      /proposal/,
    );
    await call(base + '/resolution-vote', 1, { ...body, decision: 'dispute' });
    assert.equal(c.detail.parse(await call(base)).status, 'Community verified');
    await call(base + '/resolution-vote', 2, { ...body, decision: 'dispute' });
    assert.equal(c.detail.parse(await call(base)).status, 'Disputed');
    assert.ok(c.notices.parse(await call('notifications')).length);
    for (const user of [1, 2]) {
      await call(base + '/resolution-vote', user, {
        ...body,
        decision: 'reopen',
      });
      assert.equal(
        c.detail.parse(await call(base)).status,
        user === 1 ? 'Disputed' : 'Reopened',
      );
    }
    for (const action of ['complaints', 'escalate', 'evidence', 'flag']) {
      await sql`insert into civic.write_usage values(${users[0]},${action},date_trunc('hour',now()),100) on conflict(citizen,operation,hour) do update set calls=100`;
      await assert.rejects(call(base + '/' + action, 0, {}), /limit/);
      await sql`delete from civic.write_usage where citizen=${users[0]} and operation=${action}`;
    }

    process.env.CIVIC_ADMIN_IDS = users[2];
    await assert.rejects(call('admin/flags', 1), /admin/i);
    for (const user of [0, 0, 1])
      await call(base + '/flag', user, { reason: 'Spam' });
    assert.equal(c.detail.parse(await call(base)).id, caseId);
    await call(base + '/flag', 2, { reason: 'Spam' });
    await assert.rejects(call(base), /not found/);
    assert.equal(c.stats.parse(await call('home')).total, 0);
    assert.equal(c.flagQueue.parse(await call('admin/flags', 2))[0].id, caseId);
    await call('admin/flags/' + caseId, 2, { action: 'restore' });
    assert.equal(c.detail.parse(await call(base)).id, caseId);
    await sql`delete from civic.write_usage where citizen=${users[0]} and operation='issues'`;
    for (let i = 0; i < 40; i++) {
      await call('issues', 0, {
        ...input,
        photos: [photo(0)],
        requestId: crypto.randomUUID(),
      });
    }
    signingBatches.length = 0;
    const first = c.page.parse(await call('issues'));
    assert.equal(first.items.length, 40);
    assert.equal(signingBatches.length, 1);
    assert.equal(signingBatches[0].length, 40);
    assert.equal(new Set(first.items.map((issue) => issue.coverUrl)).size, 40);
    const last = c.page.parse(
      await call('issues', 0, undefined, '?cursor=' + first.nextCursor),
    );
    assert.equal(last.items.length, 1);
    await assert.rejects(
      call('issues', 0, {
        ...input,
        requestId: crypto.randomUUID(),
        photos: [photo(0)],
      }),
      /limit/,
    );
    await call(base + '/flag', 1, { reason: 'Spam' });
    await call('admin/flags/' + caseId, 2, { action: 'remove' });
    await assert.rejects(call(base), /not found/);
    assert.ok(first.items.every((issue) => issue.id !== last.items[0].id));
  } finally {
    global.fetch = original;
    await database().end();
    await server.stop();
    await pg.close();
  }
});
