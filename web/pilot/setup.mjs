import { randomBytes, createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
const folder = '../.pilot-private/';
const base = 'https://civictrace-feedback.rohitaggarwal376.workers.dev/';
const rows = [];
const urls = [];
for (const id of ['P1', 'P2', 'P3', 'P4', 'P5', 'QA']) {
  const key = randomBytes(24).toString('hex');
  const hash = createHash('sha256').update(key).digest('hex');
  rows.push(
    "INSERT INTO invites(id,digest,expires) VALUES('" +
      id +
      "','" +
      hash +
      "'," +
      (Date.now() + 90 * 86400000) +
      ');',
  );
  if (id === 'QA')
    writeFileSync(folder + 'qa.txt', key, { mode: 0o600, flag: 'wx' });
  else urls.push(id + '  ' + base + '#' + key);
}
const invite =
  'Hi! I’m testing CivicTrace for the Build with Codex challenge. Could you spend about 4 minutes trying a fictional footpath repair and answering a few questions? Open your personal link below and follow the instructions. No sign-in, real complaint, photo or location is needed. Participation is voluntary. Please be candid, even if something fails. Your responses are linked to your invitation code. Please don’t forward this one-use link.';
writeFileSync(
  folder + 'invitations.txt',
  invite +
    '\n\nCopy one different link per person. Do not send the entire file.\n\n' +
    urls.join('\n\n') +
    '\n',
  { mode: 0o600, flag: 'wx' },
);
writeFileSync(folder + 'seed.sql', rows.join('\n'), {
  mode: 0o600,
  flag: 'wx',
});
