import { AsyncLocalStorage } from 'node:async_hooks';
import postgres from 'postgres';
import { createClient } from '@supabase/supabase-js';
import type { z } from 'zod';
import { photo } from '@civictrace/contracts';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
function env(name: string) {
  const value = process.env[name];
  if (!value)
    throw new HttpError(503, 'The service is awaiting configuration.');
  return value;
}
const requestPool = new AsyncLocalStorage<ReturnType<typeof postgres>>();

export async function withWorkerDatabase<T>(run: () => Promise<T>) {
  const db = postgres(env('DATABASE_URL'), {
    prepare: false,
    max: 1,
    connect_timeout: 10,
  });
  try {
    return await requestPool.run(db, run);
  } finally {
    await db.end({ timeout: 2 });
  }
}

let pool: ReturnType<typeof postgres> | undefined;
export function database() {
  const local = requestPool.getStore();
  if (local) return local;
  return (pool ??= postgres(env('DATABASE_URL'), {
    prepare: false,
    max: process.env.NODE_ENV === 'test' ? 1 : 4,
    idle_timeout: 15,
  }));
}
export type Db = ReturnType<typeof database> | postgres.TransactionSql;
export function storage() {
  return createClient(env('SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export async function identity(req: Request) {
  const token = req.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
  if (!token) throw new HttpError(401, 'Sign in to continue.');
  const { data, error } = await storage().auth.getUser(token);
  if (error || !data.user) throw new HttpError(401, 'Please sign in again.');
  return data.user.id;
}
export async function signedUrls(
  paths: string[],
  bucketName = 'civic-evidence',
) {
  const unique = [...new Set(paths)];
  const urls = new Map<string, string>();
  if (!unique.length) return urls;
  const bucket = storage().storage.from(bucketName);
  // Bound each request even for long evidence timelines.
  for (let start = 0; start < unique.length; start += 100) {
    const batch = unique.slice(start, start + 100);
    const { data, error } = await bucket.createSignedUrls(batch, 3600);
    if (error || !data)
      throw new HttpError(503, 'Evidence is temporarily unavailable.');
    for (const row of data) {
      if (row.path && row.signedUrl && !row.error)
        urls.set(row.path, row.signedUrl);
    }
    if (batch.some((path) => !urls.has(path)))
      throw new HttpError(503, 'Evidence is temporarily unavailable.');
  }
  return urls;
}

export async function owned(
  citizen: string,
  photos: z.infer<typeof photo>[],
  bucketName = 'civic-evidence',
) {
  if (
    photos.some(
      (photo) =>
        Date.parse(photo.timestamp) > Date.now() ||
        (photo.capturedAt && Date.parse(photo.capturedAt) > Date.now()),
    )
  )
    throw new HttpError(400, 'Evidence timestamps cannot be in the future.');
  if (new Set(photos.map((p) => p.path)).size !== photos.length)
    throw new HttpError(400, 'Choose distinct photographs.');
  await Promise.all(
    photos.map(async (p) => {
      if (!p.path.startsWith(citizen + '/'))
        throw new HttpError(403, 'Choose your own evidence.');
      const bucket = storage().storage.from(bucketName);
      const { data, error } = await bucket.info(p.path);
      if (
        error ||
        !data ||
        !(
          bucketName === 'civic-acknowledgements'
            ? ['application/pdf', 'image/jpeg']
            : ['image/jpeg']
        ).includes(data.contentType ?? data.metadata?.mimetype ?? '')
      )
        throw new HttpError(400, 'Upload a JPEG photograph first.');
    }),
  );
}
