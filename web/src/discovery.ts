import { z } from 'zod';
import { categories, severities, statuses } from '@civictrace/contracts';
import type { Db } from './context';
import { iso, summaries } from './cases';

const filters = z.object({
  q: z.string().max(200).optional(),
  category: z.enum(categories).optional(),
  severity: z.enum(severities).optional(),
  status: z.enum(statuses).optional(),
  scope: z
    .enum(['reported', 'contributed', 'subscribed', 'complaints'])
    .optional(),
  cursor: z.uuid().optional(),
  bounds: z
    .string()
    .transform((v) =>
      z
        .tuple([
          z.number().min(-180).max(180),
          z.number().min(-90).max(90),
          z.number().min(-180).max(180),
          z.number().min(-90).max(90),
        ])
        .parse(v.split(',').map(Number)),
    )
    .optional(),
});
export async function discover(
  db: Db,
  citizen: string,
  params: URLSearchParams,
) {
  const f = filters.parse(Object.fromEntries(params));
  const b = f.bounds;
  const rows = await db`select i.id from civic.visible_issues i where true
    ${f.q ? db`and (location->>'address' ilike ${'%' + f.q + '%'} or assessment->>'title' ilike ${'%' + f.q + '%'})` : db``}
    ${f.category ? db`and assessment->>'category'=${f.category}` : db``}
    ${f.severity ? db`and assessment->>'severity'=${f.severity}` : db``}
    ${f.status ? db`and status=${f.status}` : db``}
    ${f.scope === 'reported' ? db`and author=${citizen}` : db``}
    ${f.scope === 'complaints' ? db`and status<>'Community verified' and exists(select from civic.complaints where issue=i.id and author=${citizen})` : db``}
    ${f.scope === 'contributed' ? db`and exists(select from civic.evidence where issue=i.id and author=${citizen} and kind<>'Original')` : db``}
    ${f.scope === 'subscribed' ? db`and exists(select from civic.subscriptions where issue=i.id and citizen=${citizen})` : db``}
    ${b ? db`and (location->>'longitude')::float between ${b[0]} and ${b[2]} and (location->>'latitude')::float between ${b[1]} and ${b[3]}` : db``}
    ${f.cursor ? db`and (created,id)<(select created,id from civic.visible_issues where id=${f.cursor})` : db``}
    order by created desc,id desc limit 41`;
  const ids = rows.slice(0, 40).map((r) => r.id);
  return {
    items: await summaries(db, ids),
    nextCursor: rows.length > 40 ? ids.at(-1) : null,
  };
}
export async function notices(db: Db, citizen: string) {
  const rows =
    await db`select e.* from civic.events e join civic.visible_issues i on i.id=e.issue join civic.notifications n on n.event=e.id where n.citizen=${citizen} order by e.created desc limit 60`;
  return rows.map((r) => ({
    id: r.id,
    issue: r.issue,
    label: r.label,
    created: iso(r.created),
  }));
}
export function distanceSql(db: Db, lat: number, lon: number) {
  return db`6371000*2*asin(sqrt(least(1.0,power(sin(radians((location->>'latitude')::float-${lat})/2),2)+cos(radians(${lat}::float))*cos(radians((location->>'latitude')::float))*power(sin(radians((location->>'longitude')::float-${lon})/2),2))))`;
}
export async function dashboard(db: Db, citizen: string, p: URLSearchParams) {
  const local = p.has('lat') && p.has('lon');
  const where = local
    ? db`where ${distanceSql(db, z.coerce.number().min(-90).max(90).parse(p.get('lat')), z.coerce.number().min(-180).max(180).parse(p.get('lon')))}<=5000`
    : db``;
  const [counts] =
    await db`select count(*)::int total,count(*) filter(where status='Community verified')::int verified from civic.visible_issues ${where}`;
  const [active] =
    await db`select count(distinct c.issue)::int n from civic.complaints c join civic.visible_issues i on i.id=c.issue where c.author=${citizen} and i.status<>'Community verified'`;
  const recent =
    await db`select * from (select id,status,updated from civic.visible_issues ${where}) s where status<>'Community verified' order by updated desc limit 5`;
  const resolved =
    await db`select * from (select id,status,updated from civic.visible_issues ${where}) s where status='Community verified' order by updated desc limit 5`;
  const events =
    await db`select e.* from civic.events e join (select id from civic.visible_issues ${where}) s on s.id=e.issue order by created desc limit 6`;
  return {
    ...counts,
    open: counts.total - counts.verified,
    active: active.n,
    recent: await summaries(
      db,
      recent.map((r) => r.id),
    ),
    resolved: await summaries(
      db,
      resolved.map((r) => r.id),
    ),
    activity: events.map((e) => ({
      id: e.id,
      issue: e.issue,
      label: e.label,
      created: iso(e.created),
    })),
  };
}
