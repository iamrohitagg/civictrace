import { z } from 'zod';

type DB = {
  prepare(sql: string): {
    bind(...values: (string | number)[]): {
      run(): Promise<{ meta: { changes: number } }>;
      first(): Promise<{ submitted: number | null } | null>;
    };
  };
};
const answer = z
  .object({
    consent: z.literal('yes'),
    device: z.enum(['phone', 'computer', 'tablet']),
    task: z.enum(['alone', 'help', 'blocked']),
    split: z.enum(['verified', 'pending', 'disputed', 'unsure', 'blocked']),
    closure: z.enum(['official', 'community', 'unsure', 'blocked']),
    ease: z.enum(['1', '2', '3', '4', '5', 'na']),
    change: z.string().trim().min(1).max(600),
    use: z.enum(['yes', 'maybe', 'no']),
    why: z.string().trim().max(500),
    quote: z.enum(['yes', 'no']),
  })
  .strict();
export type Answer = z.infer<typeof answer>;
async function digest(key: string) {
  const bytes = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(key),
  );
  return Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, '0'),
  ).join('');
}
function reply(status: number) {
  return new Response(null, {
    status,
    headers: { 'Cache-Control': 'no-store' },
  });
}
const pilot = {
  async fetch(req: Request, { DB }: { DB: DB }) {
    const u = new URL(req.url);
    if (u.pathname !== '/response') return reply(404);
    if (!['GET', 'POST'].includes(req.method)) return reply(405);
    const key = req.headers
      .get('Authorization')
      ?.match(/^Bearer ([a-f0-9]{48})$/)?.[1];
    if (!key) return reply(403);
    const hash = await digest(key);
    const now = Date.now();
    if (req.method === 'GET') {
      const row = await DB.prepare(
        'SELECT submitted FROM invites WHERE digest=? AND expires>?',
      )
        .bind(hash, now)
        .first();
      return reply(!row ? 403 : row.submitted ? 409 : 204);
    }
    if (req.headers.get('Origin') !== u.origin) return reply(403);
    if (req.headers.get('Content-Type') !== 'application/json')
      return reply(415);
    if (Number(req.headers.get('Content-Length') ?? Infinity) > 8192)
      return reply(413);
    const parsed = answer.safeParse(await req.json().catch(() => null));
    if (!parsed.success) return reply(400);
    const updated = await DB.prepare(
      'UPDATE invites SET submitted=?,answer=? WHERE digest=? AND submitted IS NULL AND expires>?',
    )
      .bind(now, JSON.stringify(parsed.data), hash, now)
      .run();
    if (updated.meta.changes === 1) return reply(201);
    const row = await DB.prepare(
      'SELECT submitted FROM invites WHERE digest=? AND expires>?',
    )
      .bind(hash, now)
      .first();
    return reply(row ? 409 : 403);
  },
  async scheduled(_event: unknown, { DB }: { DB: DB }) {
    await DB.prepare('DELETE FROM invites WHERE expires<=?')
      .bind(Date.now())
      .run();
  },
};

export default pilot;
