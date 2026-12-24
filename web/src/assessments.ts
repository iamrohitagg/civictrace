import { z } from 'zod';
import * as c from '@civictrace/contracts';
import { HttpError, owned, type Db, type database } from './context';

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

export async function prepareReport(citizen: string, body: unknown) {
  const input = c.capture
    .extend({ category: z.enum(c.categories).optional() })
    .parse(body);
  await owned(citizen, input.photos);
  const category = input.category ?? suggestCategory(input.description);
  return c.assessment.parse({
    category,
    title: [category, input.location.address]
      .filter(Boolean)
      .join(' · ')
      .slice(0, 160),
    description: input.description || category + ' reported at this location.',
    severity: 'Moderate',
    ...c.reportDefaults[category],
  });
}

const patterns: [c.Assessment['category'], RegExp][] = [
  ['Pothole', /pothole|गड्ढ/i],
  ['Damaged footpath', /footpath|pavement|sidewalk|फुटपाथ/i],
  ['Broken streetlight', /street[ -]?light|lamp post|स्ट्रीट लाइट/i],
  ['Water leakage', /leak|burst pipe|रिसाव/i],
  ['Drainage problem', /drain|sewer|waterlog|नाली|जलभराव/i],
  ['Illegal dumping', /dumping|अवैध डंपिंग/i],
  ['Garbage accumulation', /garbage|rubbish|waste|कचरा/i],
  ['Damaged road', /road|सड़क/i],
];

function suggestCategory(notes: string) {
  return patterns.find(([, pattern]) => pattern.test(notes))?.[0] ?? 'Other';
}

export async function findDuplicates(db: Db, body: unknown) {
  const input = c.capture.extend({ assessment: c.assessment }).parse(body);
  const selected = await db<{ id: string; distance: number }[]>`
    select id, distance from (
      select id, ${distanceSql(db, input.location.latitude, input.location.longitude)} distance
      from civic.visible_issues
      where status <> 'Community verified'
        and assessment->>'category' = ${input.assessment.category}
    ) nearby
    where distance <= 750
    order by distance, id
    limit 5
  `;
  const issues = await summaries(
    db,
    selected.map((m) => m.id),
  );
  return Promise.all(
    issues.map(async (issue) => ({
      issue,
      distance: Math.round(selected.find((r) => r.id === issue.id)!.distance),
      reason:
        'Same category nearby. Compare the location and photographs before attaching evidence.',
      history: (
        await db`select label,created from civic.events where issue=${issue.id} order by created desc limit 4`
      ).map((r) => r.created.toISOString().slice(0, 10) + ' · ' + r.label),
    })),
  );
}

export async function proposeResolution(
  db: ReturnType<typeof database>,
  id: string,
  citizen: string,
  body: unknown,
) {
  const input = z.object({ photos: c.photos }).parse(body);
  await owned(citizen, input.photos);
  const [original] =
    await db`select path from civic.evidence where issue=${id} and kind='Original' order by created,id limit 1`;
  if (!original) throw new HttpError(409, 'Original evidence is unavailable.');
  const review = c.verification.parse({
    outcome: 'Awaiting citizen review',
    changes: 'A citizen submitted updated photographs for comparison.',
    limitations: 'Compare the site and repair with the original before voting.',
  });
  // A row lock serializes retries and case status changes for this issue.
  return db.begin(async (tx) => {
    const issue = await requireCase(tx, id, true);
    const [prior] =
      await tx`select id from civic.reviews where issue=${id} and author=${citizen} and path=${input.photos[0].path}`;
    if (prior) return { id };
    if (!c.proposalStates.includes(issue.status))
      throw new HttpError(
        409,
        'A repair proposal is unavailable in this state.',
      );
    await attach(tx, id, citizen, input.photos, 'Resolution');
    await tx`insert into civic.reviews(issue,author,assessment,path) values(${id},${citizen},${tx.json(review)},${input.photos[0].path})`;
    await record(
      tx,
      id,
      citizen,
      'Repair proposed for community review',
      'Resolution reported',
    );
    return { id };
  });
}
