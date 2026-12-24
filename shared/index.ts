import { z } from 'zod';

export const categories = [
  'Pothole',
  'Damaged road',
  'Garbage accumulation',
  'Water leakage',
  'Broken streetlight',
  'Drainage problem',
  'Damaged footpath',
  'Illegal dumping',
  'Other',
] as const;
export const statuses = [
  'Reported',
  'Community confirmed',
  'Complaint prepared',
  'Submitted',
  'Resolution reported',
  'Community verified',
  'Disputed',
  'Reopened',
] as const;
export const severities = ['Low', 'Moderate', 'High'] as const;
export const outcomes = [
  'Awaiting citizen review',
  'Appears resolved',
  'Partially resolved',
  'Unresolved',
  'Insufficient evidence',
] as const;
export const location = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  accuracy: z.number().nonnegative().nullable(),
  address: z.string().trim().max(500),
});
export const provenance = z.object({
  source: z.enum(['camera', 'gallery']).optional(),
  capturedAt: z.iso.datetime().optional(),
  gps: location
    .pick({ latitude: true, longitude: true })
    .extend({ accuracy: location.shape.accuracy.optional() })
    .optional(),
});
export const photo = provenance.extend({
  path: z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.jpg$/),
  timestamp: z.iso.datetime(),
});
export const photos = z.array(photo).min(1).max(5);
export const capture = z.object({
  photos,
  location,
  description: z.string().trim().max(2000),
});
export const assessment = z.object({
  title: z.string().min(3).max(160),
  category: z.enum(categories),
  description: z.string().min(1).max(2000),
  severity: z.enum(severities),
  impact: z.string().min(1).max(1000),
  department: z.string().min(1).max(200),
  confidence: z.number().min(0).max(1).optional(),
});
export const report = capture.extend({ assessment, requestId: z.uuid() });
export const verification = z.object({
  changes: z.string(),
  outcome: z.enum(outcomes),
  confidence: z.number().min(0).max(1).optional(),
  limitations: z.string(),
});
export const summary = assessment.extend({
  id: z.uuid(),
  status: z.enum(statuses),
  location,
  coverUrl: z.url().nullable(),
  address: z.string().nullable(),
  supporters: z.number(),
  created: z.string(),
  updated: z.string(),
});
export const page = z.object({
  items: z.array(summary),
  nextCursor: z.string().nullable(),
});
export const evidence = provenance.extend({
  id: z.uuid(),
  kind: z.enum(['Original', 'Supporting', 'Resolution']),
  url: z.url(),
  timestamp: z.string(),
  created: z.string(),
});
export const complaint = z.object({
  id: z.uuid(),
  language: z.enum(['en', 'hi']),
  body: z.string(),
  reference: z.string().nullable(),
  ackUrl: z.url().nullable(),
  mine: z.boolean(),
  created: z.string(),
});
export const detail = summary.extend({
  evidence: z.array(evidence),
  events: z.array(z.object({ label: z.string(), created: z.string() })),
  complaints: z.array(complaint),
  review: verification.extend({ id: z.uuid(), photoUrl: z.url() }).nullable(),
  subscribed: z.boolean(),
  confirmed: z.boolean(),
  mine: z.boolean(),
  canVote: z.boolean(),
  votes: z.object({
    verify: z.number(),
    dispute: z.number(),
    reopen: z.number(),
    required: z.number(),
    mine: z.enum(['verify', 'dispute', 'reopen']).nullable(),
  }),
});
export const matches = z.array(
  z.object({
    issue: summary,
    distance: z.number(),
    reason: z.string(),
    history: z.array(z.string()),
  }),
);
export const vote = z.object({
  reviewId: z.uuid(),
  decision: z.enum(['verify', 'dispute', 'reopen']),
});
export const reference = z.object({
  reference: z.string().trim().min(1).max(150),
  ack: photo
    .extend({
      path: z.string().regex(/^[a-f0-9-]{36}\/[a-f0-9-]{36}\.(jpg|pdf)$/),
    })
    .optional(),
});
export const resultId = z.object({ id: z.uuid() });
export const language = z.object({ language: z.enum(['en', 'hi']) });
export const notices = z.array(
  z.object({
    id: z.uuid(),
    issue: z.uuid(),
    label: z.string(),
    created: z.string(),
  }),
);
export const stats = z.object({
  total: z.number(),
  open: z.number(),
  verified: z.number(),
  active: z.number(),
  recent: z.array(summary),
  resolved: z.array(summary),
  activity: notices,
});
export type Capture = z.infer<typeof capture>;
export type Assessment = z.infer<typeof assessment>;
export type Issue = z.infer<typeof summary>;
export type Detail = z.infer<typeof detail>;

// Preserve eligibility for earlier records that already have a visual assessment.
export function reviewEligible(outcome: string) {
  return (
    outcome === 'Awaiting citizen review' || outcome === 'Appears resolved'
  );
}

export const reportDefaults: Record<
  Assessment['category'],
  Pick<Assessment, 'department' | 'impact'>
> = {
  Pothole: {
    department: 'Road maintenance',
    impact: 'Possible hazard for vehicles and cyclists.',
  },
  'Damaged road': {
    department: 'Road maintenance',
    impact: 'Possible disruption to road users.',
  },
  'Damaged footpath': {
    department: 'Municipal public works',
    impact: 'Possible obstruction or trip hazard for pedestrians.',
  },
  'Broken streetlight': {
    department: 'Street lighting',
    impact: 'Reduced visibility after dark.',
  },
  'Garbage accumulation': {
    department: 'Municipal sanitation',
    impact: 'Possible sanitation concerns for nearby residents.',
  },
  'Illegal dumping': {
    department: 'Municipal sanitation',
    impact: 'Waste may obstruct public space.',
  },
  'Water leakage': {
    department: 'Water supply',
    impact: 'Possible water loss and slippery surfaces.',
  },
  'Drainage problem': {
    department: 'Drainage and sewerage',
    impact: 'Possible flooding or standing water.',
  },
  Other: {
    department: 'Municipal help desk',
    impact: 'Local impact requires inspection.',
  },
};

export const flagQueue = z.array(
  z.object({
    id: z.uuid(),
    title: z.string(),
    moderation: z.enum(['visible', 'hidden']),
    reasons: z.array(z.string()),
  }),
);
export const moderationAction = z.object({
  action: z.enum(['restore', 'remove']),
});
export const proposalStates = [
  'Reported',
  'Community confirmed',
  'Complaint prepared',
  'Submitted',
  'Reopened',
];

// Call only after checking eligibility and counting distinct voters in this round.
export const confirmationsRequired = 2;
export function reviewResult(
  decision: z.infer<typeof vote>['decision'],
  matchingVotes: number,
) {
  if (matchingVotes < confirmationsRequired) return null;
  return ({
    verify: 'Community verified',
    dispute: 'Disputed',
    reopen: 'Reopened',
  } as const)[decision];
}
