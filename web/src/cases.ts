import { confirmationsRequired } from '@civictrace/contracts';
import type { Db } from './context';
import { HttpError, signedUrls } from './context';
import type { Capture, Issue, Detail } from '@civictrace/contracts';
export const iso = (value: Date) => value.toISOString();

export async function summaries(db: Db, ids: string[]): Promise<Issue[]> {
  if (!ids.length) return [];
  const records =
    await db`select i.*, (select path from civic.evidence where issue=i.id and kind='Original' order by created,id limit 1) cover,
   (select count(*)::int from (select citizen from civic.confirmations where issue=i.id union select author from civic.evidence where issue=i.id and kind in ('Original','Supporting')) citizens) supporters
   from civic.visible_issues i where i.id=any(${ids}::uuid[])`;
  const covers = await signedUrls(
    records.flatMap((r) => (r.cover ? [r.cover] : [])),
  );
  const mapped = records.map((r) => ({
    ...r.assessment,
    id: r.id,
    location: r.location,
    status: r.status,
    address: r.location.address || null,
    supporters: r.supporters,
    coverUrl: covers.get(r.cover) ?? null,
    created: iso(r.created),
    updated: iso(r.updated),
  }));
  const byId = new Map(mapped.map((r) => [r.id, r]));
  return ids.map((id) => byId.get(id)).filter(Boolean);
}
export async function requireCase(db: Db, id: string, lock = false) {
  const [row] =
    await db`select * from civic.visible_issues where id=${id} ${lock ? db`for update` : db``}`;
  if (!row) throw new HttpError(404, 'Issue not found.');
  return row;
}
export async function record(
  db: Db,
  id: string,
  citizen: string,
  label: string,
  status?: string,
  notify = true,
) {
  await db`update civic.issues set updated=now(),status=coalesce(${status ?? null},status) where id=${id}`;
  const [event] =
    await db`insert into civic.events(issue,label) values(${id},${label}) returning id`;
  if (!notify) return;
  await db`insert into civic.notifications(event,citizen) select ${event.id},citizen from civic.subscriptions where issue=${id} and citizen<>${citizen}`;
}
export async function attach(
  db: Db,
  id: string,
  citizen: string,
  photos: Capture['photos'],
  kind: string,
) {
  const rows = photos.map((photo) => ({
    issue: id,
    author: citizen,
    kind,
    path: photo.path,
    captured: photo.capturedAt ?? photo.timestamp,
    provenance: db.json({
      source: photo.source ?? null,
      capturedAt: photo.capturedAt ?? null,
      gps: photo.gps ?? null,
    }),
  }));
  await db`insert into civic.evidence ${db(rows, 'issue', 'author', 'kind', 'path', 'captured', 'provenance')}`;
}
export async function detail(
  db: Db,
  id: string,
  citizen: string,
): Promise<Detail> {
  const [issue] = await summaries(db, [id]);
  if (!issue) throw new HttpError(404, 'Issue not found.');
  const [evidence, events, complaints, reviews, [flags]] = await Promise.all([
    db`select * from civic.evidence where issue=${id} order by captured,created,id`,
    db`select label,created from civic.events where issue=${id} order by created,id`,
    db`select * from civic.complaints where issue=${id} order by created desc`,
    db`select * from civic.reviews where issue=${id} order by created desc limit 1`,
    db`select exists(select from civic.subscriptions where issue=${id} and citizen=${citizen}) subscribed,exists(select from civic.confirmations where issue=${id} and citizen=${citizen}) confirmed, exists(select from civic.visible_issues where id=${id} and author=${citizen}) mine`,
  ]);
  const review = reviews[0];
  const ballots = review
    ? await db`select decision,citizen from civic.review_votes where review=${review.id} and stage=${issue.status}`
    : [];
  const count = (decision: string) =>
    ballots.filter((row) => row.decision === decision).length;
  const [evidenceUrls, acknowledgements] = await Promise.all([
    signedUrls([
      ...evidence.map((e) => e.path),
      ...(review ? [review.path] : []),
    ]),
    signedUrls(
      complaints.flatMap((c) => (c.ack && c.author === citizen ? [c.ack] : [])),
      'civic-acknowledgements',
    ),
  ]);
  return {
    ...issue,
    evidence: evidence.map((e) => ({
      id: e.id,
      kind: e.kind,
      source: e.provenance.source ?? undefined,
      capturedAt: e.provenance.capturedAt ?? undefined,
      gps: e.provenance.gps ?? undefined,
      url: evidenceUrls.get(e.path)!,
      timestamp: iso(e.captured),
      created: iso(e.created),
    })),
    events: events.map((e) => ({ label: e.label, created: iso(e.created) })),
    complaints: complaints.map((c) => ({
      id: c.id,
      body: c.body,
      language: c.language,
      created: iso(c.created),
      mine: c.author === citizen,
      reference: c.reference,
      ackUrl:
        c.ack && c.author === citizen ? acknowledgements.get(c.ack)! : null,
    })),
    subscribed: flags.subscribed,
    confirmed: flags.confirmed,
    mine: flags.mine,
    votes: {
      verify: count('verify'),
      dispute: count('dispute'),
      reopen: count('reopen'),
      required: confirmationsRequired,
      mine: ballots.find((row) => row.citizen === citizen)?.decision ?? null,
    },
    canVote: !!review && review.author !== citizen,
    review: review
      ? {
          ...review.assessment,
          id: review.id,
          photoUrl: evidenceUrls.get(review.path)!,
        }
      : null,
  };
}
