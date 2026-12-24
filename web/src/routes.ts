import {
  limitWrite,
  hideFlagged,
  moderate,
} from './integrity';
import { z } from 'zod';
import * as c from '@civictrace/contracts';
import { database, HttpError, identity, owned } from './context';
import {
  prepareReport,
  proposeResolution,
  findDuplicates,
  reserveAssessmentQuota,
} from './assessments';
import { attach, detail, record, requireCase } from './cases';
import { dashboard, discover, notices } from './discovery';
import { draft } from './complaints';

export async function route(req: Request, path: string[]) {
  const citizen = await identity(req);
  const db = database();
  const key = path.join('/');
  if (path[0] === 'admin' && path[1] === 'flags')
    return moderate(db, citizen, req, path);
  const params = new URL(req.url).searchParams;
  if (req.method === 'GET') {
    if (key === 'issues') return discover(db, citizen, params);
    if (key === 'home') return dashboard(db, citizen, params);
    if (key === 'notifications') return notices(db, citizen);
    if (path.length === 2 && path[0] === 'issues')
      return detail(db, z.uuid().parse(path[1]), citizen);
    throw new HttpError(404, 'Unknown resource.');
  }
  const body: unknown = await req.json().catch(() => {
    throw new HttpError(400, 'Expected a JSON request.');
  });
  if (key === 'devices/register') {
    const { token, enabled } = z
      .object({
        token: z
          .string()
          .regex(/^(ExponentPushToken|ExpoPushToken)\[[\w-]+\]$/),
        enabled: z.boolean(),
      })
      .parse(body);
    if (enabled)
      await db`insert into civic.devices values(${token},${citizen}) on conflict(token) do update set citizen=excluded.citizen`;
    else
      await db`delete from civic.devices where token=${token} and citizen=${citizen}`;
    return { ok: true };
  }
  const isDraft = key === 'issues/draft' || key === 'ai/analyze-issue';
  if (
    isDraft ||
    key === 'issues/find-duplicates' ||
    path[2] === 'verify-resolution'
  ) {
    await reserveAssessmentQuota(db, citizen);
  }
  if (isDraft) return prepareReport(citizen, body);
  if (key === 'issues/find-duplicates') return findDuplicates(db, body);
  if (key === 'issues') {
    const input = c.report.parse(body);
    const [previous] =
      await db`select id from civic.issues where author=${citizen} and request_id=${input.requestId}`;
    if (previous) return { id: previous.id };
    await limitWrite(db, citizen, 'issues');
    await owned(citizen, input.photos);
    // The client keeps its request ID across retries to prevent duplicate cases.
    return db.begin(async (tx) => {
      const [created] = await tx`
          insert into civic.issues(author, request_id, assessment, location)
          values (${citizen}, ${input.requestId}, ${tx.json(input.assessment)}, ${tx.json(input.location)})
          on conflict (author, request_id) do nothing
          returning id
        `;
      if (!created) {
        const [existing] =
          await tx`select id from civic.issues where author=${citizen} and request_id=${input.requestId}`;
        return { id: existing.id };
      }
      await attach(tx, created.id, citizen, input.photos, 'Original');
      await tx`insert into civic.subscriptions values(${created.id},${citizen})`;
      await record(tx, created.id, citizen, 'Issue reported');
      return { id: created.id };
    });
  }
  if (path[0] !== 'issues' || path.length < 3)
    throw new HttpError(404, 'Unknown resource.');
  const id = z.uuid().parse(path[1]);
  const action = path.slice(2).join('/');
  await requireCase(db, id);
  await limitWrite(db, citizen, action);
  if (action === 'verify-resolution')
    return proposeResolution(db, id, citizen, body);
  if (action === 'complaints' || action === 'escalate') {
    const { language } = c.language.parse(body);
    const data = await detail(db, id, citizen);
    return db.begin(async (tx) => {
      const row = await requireCase(tx, id, true);
      if (
        action === 'escalate' &&
        !data.complaints.some((item) => item.mine && item.reference)
      )
        throw new HttpError(409, 'A submitted complaint is required.');
      if (action === 'escalate' && row.status === 'Community verified')
        throw new HttpError(409, 'This case is already verified.');
      const [saved] =
        await tx`insert into civic.complaints(issue,author,language,body) values(${id},${citizen},${language},${draft(data, language, action === 'escalate')}) returning id`;
      await record(
        tx,
        id,
        citizen,
        action === 'escalate'
          ? 'Escalation draft prepared'
          : 'Complaint prepared',
        ['Reported', 'Community confirmed'].includes(row.status)
          ? 'Complaint prepared'
          : undefined,
        false,
      );
      return { id: saved.id };
    });
  }
  const supporting =
    action === 'evidence'
      ? z.object({ photos: c.photos }).parse(body).photos
      : null;
  const reference =
    path.length === 5 && path[2] === 'complaints' && path[4] === 'submit'
      ? c.reference.parse(body)
      : null;
  if (supporting) await owned(citizen, supporting);
  if (reference?.ack)
    await owned(citizen, [reference.ack], 'civic-acknowledgements');
  // Serialize mutations before reading status or deciding which records to write.
  return db.begin(async (tx) => {
    const issue = await requireCase(tx, id, true);
    if (action === 'confirm') {
      const inserted =
        await tx`insert into civic.confirmations values(${id},${citizen}) on conflict do nothing returning citizen`;
      if (inserted.length)
        await record(
          tx,
          id,
          citizen,
          'Citizen confirmed issue',
          issue.status === 'Reported' && issue.author !== citizen
            ? 'Community confirmed'
            : undefined,
        );
    } else if (supporting) {
      const existing = await tx`
          select path from civic.evidence
          where issue = ${id} and author = ${citizen} and kind = 'Supporting'
            and path = any(${supporting.map((photo) => photo.path)}::text[])
        `;
      // A retry may contain a mix of new and already attached photographs.
      const seen = new Set(existing.map((row) => row.path));
      const fresh = supporting.filter((photo) => !seen.has(photo.path));
      if (!fresh.length) return { id };
      await attach(tx, id, citizen, fresh, 'Supporting');
      await record(tx, id, citizen, 'Supporting photographs added');
    } else if (action === 'subscribe') {
      const { enabled } = z.object({ enabled: z.boolean() }).parse(body);
      if (enabled)
        await tx`insert into civic.subscriptions values(${id},${citizen}) on conflict do nothing`;
      else
        await tx`delete from civic.subscriptions where issue=${id} and citizen=${citizen}`;
    } else if (action === 'flag') {
      const { reason } = z
        .object({ reason: z.string().trim().min(3).max(500) })
        .parse(body);
      await tx`insert into civic.flags values(${id},${citizen},${reason}) on conflict(issue,citizen) do update set reason=excluded.reason`;
      await hideFlagged(tx, id);
    } else if (action === 'resolution-vote') {
      const input = c.vote.parse(body);
      const [review] =
        await tx`select * from civic.reviews where issue=${id} order by created desc limit 1`;
      // Guard against votes cast on a review that has since been replaced.
      if (!review || review.id !== input.reviewId)
        throw new HttpError(409, 'Refresh the latest assessment.');
      if (review.author === citizen)
        throw new HttpError(409, 'Only independent citizens may vote.');
      if (
        input.decision === 'verify' &&
        (issue.status !== 'Resolution reported' ||
          !c.reviewEligible(review.assessment.outcome))
      )
        throw new HttpError(
          409,
          'An independent citizen must verify a proposed resolution.',
        );
      if (
        input.decision === 'reopen' &&
        issue.status !== 'Disputed' &&
        issue.status !== 'Community verified'
      )
        throw new HttpError(409, 'Only disputed or verified cases can reopen.');
      if (
        input.decision === 'dispute' &&
        !['Resolution reported', 'Community verified'].includes(issue.status)
      )
        throw new HttpError(409, 'No current resolution to dispute.');
      // A new status starts a fresh voting round on the same review.
      await tx`insert into civic.review_votes(review,stage,citizen,decision) values(${review.id},${issue.status},${citizen},${input.decision})
        on conflict(review,stage,citizen) do update set decision=excluded.decision`;
      const [votes] =
        await tx`select count(*)::int total from civic.review_votes where review=${review.id} and stage=${issue.status} and decision=${input.decision}`;
      const status = c.reviewResult(input.decision, votes.total);
      if (!status) return { id };
      await record(tx, id, citizen, status, status);
    } else if (reference) {
      const input = reference;
      const updated =
        await tx`update civic.complaints set reference=${input.reference},ack=${input.ack?.path ?? null} where id=${z.uuid().parse(path[3])} and issue=${id} and author=${citizen} and reference is null returning id`;
      if (!updated.length)
        throw new HttpError(
          409,
          'Only the draft owner can record its first official reference.',
        );
      await record(
        tx,
        id,
        citizen,
        'Official submission reference recorded',
        ['Reported', 'Community confirmed', 'Complaint prepared'].includes(
          issue.status,
        )
          ? 'Submitted'
          : undefined,
      );
    } else throw new HttpError(404, 'Unknown action.');
    return { id };
  });
}
