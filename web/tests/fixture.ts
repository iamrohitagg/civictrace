import type { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
export async function migrate(db: PGlite) {
  await db.exec(`create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql as 'select null::uuid';
 create schema storage;create table storage.buckets(id text,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);create table storage.objects(bucket_id text,name text);create function storage.foldername(text) returns text[] language sql as 'select string_to_array($1,''/'')';`);
  await db.exec(
    await readFile('supabase/migrations/001_civictrace.sql', 'utf8'),
  );
  await db.exec(
    await readFile('supabase/migrations/002_integrity.sql', 'utf8'),
  );
}
