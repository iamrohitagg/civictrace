import { z } from 'zod';
import * as c from '@civictrace/contracts';
import {
  HttpError,
  owned,
  signedUrls,
  type Db,
  type database,
} from './context';
import { assess } from './ai';
import { attach, record, requireCase, summaries } from './cases';
import { distanceSql } from './discovery';

// Reserve quota atomically so concurrent requests share the same hourly limit.
export async function reserveAssessmentQuota(db: Db, citizen: string) {
  const quota = await db`
      insert into civic.ai_usage values (${citizen}, date_trunc('hour', now()), 1)
      on conflict (citizen, hour) do update
        set calls = civic.ai_usage.calls + 1
        where civic.ai_usage.calls < 40
      returning calls
    `;
  if (!quota.length)
    throw new HttpError(
      429,
      'Hourly assessment limit reached. Try again later.',
    );
}

// Preserve the input order, including the original photograph in comparisons.
async function assessmentImages(paths: string[]) {
  const urls = await signedUrls(paths);
  return paths.map((path) => urls.get(path)!);
}

export async function analyzeIssue(
  citizen: string,
  body: unknown,
  signal: AbortSignal,
) {
  const input = c.capture.parse(body);
  await owned(citizen, input.photos);
  const paths = input.photos.map((photo) => photo.path);
  return assess(
    `Return title, category (one of ${c.categories.join(', ')}), description, severity (Low, Moderate or High), impact, department and numerical confidence from 0 to 1. State uncertainty. Citizen notes: ${input.description}`,
    await assessmentImages(paths),
    c.assessment,
    signal,
  );
}

export async function findDuplicates(
  db: Db,
  body: unknown,
  signal: AbortSignal,
) {
  const input = c.capture.extend({ assessment: c.assessment }).parse(body);
  const candidates = await db`
      select * from (
        select id, assessment, status,
          ${distanceSql(db, input.location.latitude, input.location.longitude)} distance
        from civic.issues
        where status <> 'Community verified'
      ) s
      where distance <= 750
      order by (assessment->>'category' = ${input.assessment.category}) desc, distance
      limit 10
    `;
  if (!candidates.length) return [];
  const ranked = await assess(
    `Identify likely reports of the same physical defect using distance, category and semantic similarity. Return {"matches":[{"id":"candidate UUID","reason":"specific explanation"}]} in descending relevance, or an empty array. Report: ${JSON.stringify(input.assessment)}. Candidates: ${JSON.stringify(candidates)}`,
    [],
    z.object({
      matches: z.array(z.object({ id: z.uuid(), reason: z.string() })).max(10),
    }),
    signal,
  );
  // The model may only rank actual nearby candidates, once per case.
  const selected = ranked.matches
    .filter(
      (m, i, all) =>
        candidates.some((r) => r.id === m.id) &&
        all.findIndex((a) => a.id === m.id) === i,
    )
    .slice(0, 5);
  const issues = await summaries(
    db,
    selected.map((m) => m.id),
  );
  return Promise.all(
    issues.map(async (issue, i) => ({
      issue,
      distance: Math.round(candidates.find((r) => r.id === issue.id)!.distance),
      reason: selected[i].reason,
      history: (
        await db`select label,created from civic.events where issue=${issue.id} order by created desc limit 4`
      ).map((r) => r.created.toISOString().slice(0, 10) + ' · ' + r.label),
    })),
  );
}

export async function assessResolution(
  db: ReturnType<typeof database>,
  id: string,
  citizen: string,
  body: unknown,
  signal: AbortSignal,
) {
  const input = z.object({ photos: c.photos }).parse(body);
  await owned(citizen, input.photos);
  const [original] =
    await db`select path from civic.evidence where issue=${id} and kind='Original' order by created,id limit 1`;
  if (!original) throw new HttpError(409, 'Original evidence is unavailable.');
  const paths = [original.path, ...input.photos.map((photo) => photo.path)];
  const review = await assess(
    `First photograph is the original, others are new. Compare the same site. Return changes, outcome (one of ${c.outcomes.join(', ')}), confidence 0 to 1, limitations. Use Insufficient evidence if views do not match.`,
    await assessmentImages(paths),
    c.verification,
    signal,
  );
  // A row lock serializes retries and case status changes for this issue.
  return db.begin(async (tx) => {
    await requireCase(tx, id, true);
    const [prior] =
      await tx`select id from civic.reviews where issue=${id} and author=${citizen} and path=${input.photos[0].path}`;
    if (prior) return { id };
    await attach(tx, id, citizen, input.photos, 'Resolution');
    await tx`insert into civic.reviews(issue,author,assessment,path) values(${id},${citizen},${tx.json(review)},${input.photos[0].path})`;
    await record(
      tx,
      id,
      citizen,
      'Updated evidence assessed',
      'Resolution reported',
    );
    return { id };
  });
}
