import { database } from '../../../../src/context';
export async function POST(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    req.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET
  )
    return Response.json({ message: 'Unauthorised' }, { status: 401 });
  const db = database();
  await db.begin(async (tx) => {
    const due =
      await tx`insert into civic.reminders select id,date_trunc('week',now())::date from civic.visible_issues where status='Submitted' and updated<now()-interval '14 days' on conflict do nothing returning issue`;
    for (const r of due) {
      const [event] =
        await tx`insert into civic.events(issue,label) values(${r.issue},'Escalation reminder for pending complaint') returning id`;
      await tx`insert into civic.notifications(event,citizen) select distinct ${event.id}::uuid,author from civic.complaints where issue=${r.issue} and reference is not null`;
    }
  });
  const jobs =
    await db`with ready as (select j.id from civic.push_jobs j where available<=now() and attempts<8 order by available limit 100 for update skip locked)
 update civic.push_jobs j set attempts=attempts+1,available=now()+interval '10 minutes' from ready where j.id=ready.id returning j.*`;
  if (!jobs.length) return Response.json({ sent: 0 });
  const payload =
    await db`select j.id,j.token,e.issue,e.label from civic.push_jobs j join civic.notifications n on n.id=j.notification join civic.events e on e.id=n.event join civic.visible_issues i on i.id=e.issue join civic.devices d on d.token=j.token and d.citizen=n.citizen where j.id=any(${jobs.map((j) => j.id)}::uuid[])`;
  const stale = jobs
    .filter((j) => !payload.some((p) => p.id === j.id))
    .map((j) => j.id);
  if (stale.length)
    await db`delete from civic.push_jobs where id=any(${stale}::uuid[])`;
  if (!payload.length) return Response.json({ sent: 0 });
  const res = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(process.env.EXPO_ACCESS_TOKEN
        ? { Authorization: 'Bearer ' + process.env.EXPO_ACCESS_TOKEN }
        : {}),
    },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify(
      payload.map((p) => ({
        to: p.token,
        title: 'CivicTrace',
        body: p.label,
        data: { issue: p.issue },
        channelId: 'cases',
      })),
    ),
  });
  if (!res.ok)
    return Response.json({ message: 'Delivery deferred' }, { status: 503 });
  const result = (await res.json()) as {
    data: { status: string; details?: { error?: string } }[];
  };
  let sent = 0;
  for (const [i, r] of result.data.entries()) {
    const p = payload[i];
    if (!p) continue;
    if (r.status === 'ok' || r.details?.error === 'DeviceNotRegistered') {
      await db`delete from civic.push_jobs where id=${p.id}`;
      if (r.status === 'ok') sent++;
      else await db`delete from civic.devices where token=${p.token}`;
    }
  }
  return Response.json({ sent });
}
