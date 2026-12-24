import { parseEnv } from 'node:util';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createInterface } from 'node:readline/promises';

const env = parseEnv(readFileSync('.env', 'utf8'));
const mobileFile = '../mobile/.env';
const mobile = readFileSync(mobileFile, 'utf8');
const keys = [
  'SUPABASE_URL',
  'SUPABASE_SERVICE_ROLE_KEY',
  'CRON_SECRET',
  'EXPO_ACCESS_TOKEN',
  'CIVIC_ADMIN_IDS',
];
for (const key of [...keys.slice(0, 3), 'DATABASE_URL'])
  if (!env[key]) throw new Error('Missing web/.env value for ' + key);
const project = new URL(env.SUPABASE_URL);
if (
  project.origin !== new URL(parseEnv(mobile).EXPO_PUBLIC_SUPABASE_URL).origin
)
  throw new Error('Mobile and backend Supabase projects differ');
const db = new URL(env.DATABASE_URL);
if (
  !db.password ||
  db.hostname !== 'db.' + project.hostname ||
  db.username !== 'postgres'
)
  throw new Error('Expected Supabase direct postgres URL in web/.env');
const prompt = createInterface({
  input: process.stdin,
  output: process.stdout,
});
try {
  const host = (
    await prompt.question(
      'Supabase Transaction pooler hostname only (from Connect): ',
    )
  ).trim();
  if (!/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(host))
    throw new Error('Invalid pooler hostname');
  db.hostname = host;
  db.username = 'postgres.' + project.hostname.split('.')[0];
  db.port = '6543';
  db.search = '?sslmode=require';
  const secrets = Object.fromEntries(
    keys.filter((k) => env[k]).map((k) => [k, env[k]]),
  );
  secrets.DATABASE_URL = db.href;
  const dir = mkdtempSync(join(tmpdir(), 'civictrace-'));
  try {
    const file = join(dir, 'secrets.json');
    writeFileSync(file, JSON.stringify(secrets), { mode: 0o600 });
    execFileSync('wrangler', ['deploy', '--secrets-file', file], {
      stdio: 'inherit',
    });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const url = (
    await prompt.question(
      'Paste the deployed https://civictrace-api.…workers.dev URL: ',
    )
  )
    .trim()
    .replace(/\/$/, '');
  if (!/^https:\/\/civictrace-api\.[a-z0-9-]+\.workers\.dev$/.test(url))
    throw new Error('Invalid Worker URL');
  const health = await fetch(url + '/health');
  if (
    !health.ok ||
    (await health.json()).service !== 'civictrace-api' ||
    (await fetch(url + '/api/home')).status !== 401
  )
    throw new Error(
      'Worker verification failed. Mobile configuration unchanged.',
    );
  const line = 'EXPO_PUBLIC_API_URL=' + url;
  const pattern = /^EXPO_PUBLIC_API_URL=.*$/m;
  writeFileSync(
    mobileFile,
    pattern.test(mobile)
      ? mobile.replace(pattern, line)
      : mobile + '\n' + line + '\n',
  );
  console.log('Worker verified and mobile/.env updated');
} finally {
  prompt.close();
}
