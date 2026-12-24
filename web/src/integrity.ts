import { z } from 'zod';
import { flagQueue, moderationAction } from '@civictrace/contracts';
import { HttpError, type Db, type database } from './context';

const flagThreshold = 3;
const limits = new Map([
  ['issues', 40],
  ['evidence', 40],
  ['complaints', 10],
  ['escalate', 5],
  ['flag', 15],
]);

export async function limitWrite(db: Db, citizen: string, operation: string) {
  const limit = limits.get(operation);
  if (!limit) return;
  const rows =
    await db`insert into civic.write_usage values(${citizen},${operation},date_trunc('hour',now()),1)
 on conflict(citizen,operation,hour) do update set calls=civic.write_usage.calls+1
 where civic.write_usage.calls<${limit} returning calls`;
  if (!rows.length)
    throw new HttpError(429, 'Hourly write limit reached. Try again later.');
}

export async function hideFlagged(db: Db, id: string) {
  await db`update civic.issues set moderation='hidden' where id=${id}
 and (select count(*) from civic.flags where issue=${id})>=${flagThreshold}`;
}

export async function moderate(
  db: ReturnType<typeof database>,
  citizen: string,
  req: Request,
  path: string[],
) {
  const admins = process.env.CIVIC_ADMIN_IDS?.split(',').map((id) => id.trim());
  if (!admins?.includes(citizen))
    throw new HttpError(403, 'Admin access required.');
  if (req.method === 'GET' && path.length === 2) {
    return flagQueue.parse(
      await db`select i.id,i.assessment->>'title' title,i.moderation,array_agg(f.reason) reasons
 from civic.issues i join civic.flags f on f.issue=i.id where moderation<>'removed'
 group by i.id order by count(*) desc,i.id`,
    );
  }
  if (req.method !== 'POST' || path.length !== 3)
    throw new HttpError(404, 'Unknown resource.');
  const id = z.uuid().parse(path[2]);
  const { action } = moderationAction.parse(await req.json().catch(() => null));
  return db.begin(async (tx) => {
    const [row] =
      await tx`select id from civic.issues where id=${id} and moderation<>'removed' for update`;
    if (!row) throw new HttpError(404, 'Issue not found.');
    const flags = await tx`select issue from civic.flags where issue=${id}`;
    if (!flags.length) throw new HttpError(409, 'Case has no flags.');
    if (action === 'restore')
      await tx`delete from civic.flags where issue=${id}`;
    await tx`update civic.issues set moderation=${action === 'restore' ? 'visible' : 'removed'} where id=${id}`;
    return { id };
  });
}
