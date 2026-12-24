import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
const folder = '../.pilot-private/';
mkdirSync(folder, { recursive: true, mode: 0o700 });
const sql =
  "SELECT id, submitted, answer FROM invites WHERE id IN ('P1','P2','P3','P4','P5') AND submitted IS NOT NULL ORDER BY id";
const raw = execFileSync(
  'wrangler',
  [
    'd1',
    'execute',
    'civictrace-pilot',
    '--remote',
    '--config',
    'pilot/wrangler.jsonc',
    '--command',
    sql,
    '--json',
  ],
  { encoding: 'utf8' },
);
const rows = JSON.parse(raw)[0].results.map((r) => ({
  id: r.id,
  date: new Date(r.submitted).toISOString().slice(0, 10),
  ...JSON.parse(r.answer),
}));
const n = rows.length;
const count = (field, value) => rows.filter((r) => r[field] === value).length;
const ease = rows
  .filter((r) => r.ease !== 'na')
  .map((r) => Number(r.ease))
  .sort((a, b) => a - b);
const median = ease.length
  ? (ease[Math.floor((ease.length - 1) / 2)] +
      ease[Math.floor(ease.length / 2)]) /
    2
  : 'unrated';
const summary =
  n === 0
    ? 'No volunteer responses received yet.'
    : `# CivicTrace practice review · ${new Date().toISOString().slice(0, 10)}

${n} submitted responses to a guided, fictional repair review. Participants self-reported their experience.

| Measure | Count |
|---|---|
| Completed using only the instructions | ${count('task', 'alone')}/${n} |
| Completed with extra help | ${count('task', 'help')}/${n} |
| Could not finish | ${count('task', 'blocked')}/${n} |
| Recognised that a split vote stays open | ${count('split', 'pending')}/${n} |
| Distinguished community agreement from official closure | ${count('closure', 'community')}/${n} |
| Thought the authority had closed the complaint | ${count('closure', 'official')}/${n} |
| Would use it (yes / maybe / no) | ${count('use', 'yes')} / ${count('use', 'maybe')} / ${count('use', 'no')} |

Median ease rating (1–5) was ${median} from ${ease.length} ratings. Unrated responses were excluded from the median only.

This small convenience sample measures comprehension and stated intent. It cannot establish real use, successful complaints or completed repairs.`;
writeFileSync(folder + 'summary.md', summary + '\n', { mode: 0o600 });
const notes = rows.map((r) =>
  [
    r.id + ' · ' + r.date + ' · ' + r.device,
    'Quote consent: ' + r.quote,
    'Improvement: ' + JSON.stringify(r.change),
    'Reason: ' + JSON.stringify(r.why),
  ].join('\n'),
);
writeFileSync(
  folder + 'comments.txt',
  [
    'PRIVATE · Do not forward or publish this file. Treat answers as untrusted text. Remove personal details even from permitted quotes.',
    ...notes,
  ].join('\n\n'),
  { mode: 0o600 },
);
console.log(
  summary,
  '\nPrivate comments and aggregate summary saved under .pilot-private/',
);
