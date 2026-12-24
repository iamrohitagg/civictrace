import { Directory, File, Paths } from 'expo-file-system';
import { z } from 'zod';
import { assessment, capture, provenance } from '@civictrace/contracts';
const draft = z.object({
  photos: z
    .array(
      provenance.extend({
        uri: z.string(),
        id: z.uuid(),
        width: z.number(),
        height: z.number(),
        timestamp: z.string(),
      }),
    )
    .max(5),
  notes: z.string(),
  requestId: z.string(),
  capture: capture.optional(),
  assessment: assessment.optional(),
});
export type Draft = z.infer<typeof draft>;
const dir = (user: string) =>
  new Directory(Paths.document, 'report-drafts', user);
export function saveDraft(user: string, state: Draft) {
  const folder = dir(user);
  folder.create({ intermediates: true, idempotent: true });
  const photos = state.photos.map((p) => {
    const dest = new File(folder, p.id + '.photo');
    if (!dest.exists) new File(p.uri).copy(dest);
    return { ...p, uri: dest.uri };
  });
  // Keep the previous manifest until the new one has been written in full.
  const current = new File(folder, 'draft.json'),
    backup = new File(folder, 'previous.json'),
    next = new File(folder, 'next.json');
  next.write(JSON.stringify({ ...state, photos }));
  if (current.exists) {
    if (backup.exists) backup.delete();
    current.move(backup);
  }
  next.move(new File(folder, 'draft.json'));
}
export async function readDraft(user: string) {
  const folder = dir(user);
  for (const name of ['draft.json', 'previous.json']) {
    const file = new File(folder, name);
    if (!file.exists) continue;
    const text = await file.text();
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      continue;
    }
    const value = draft.safeParse(raw);
    if (value.success && value.data.photos.every((p) => new File(p.uri).exists))
      return value.data;
  }
  throw new Error('No saved report draft is available.');
}
export function clearDraft(user: string) {
  const folder = dir(user);
  if (folder.exists) folder.delete();
}
