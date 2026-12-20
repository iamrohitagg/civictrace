import { page, detail, resultId } from '@civictrace/contracts';
import { supabase } from '../auth/supabase';
import { createApi } from './client';
export type { Issue } from '@civictrace/contracts';

export const request = createApi(process.env.EXPO_PUBLIC_API_URL, async () => {
  const result = await supabase?.auth.getSession();
  return result?.data.session?.access_token;
});
export function listIssues(
  cursor: string | null,
  signal?: AbortSignal,
  filters: Record<string, string> = {},
) {
  const params = new URLSearchParams(filters);
  if (cursor) params.set('cursor', cursor);
  return request(`/api/issues?${params}`, page, { signal });
}
export function getIssue(id: string, signal?: AbortSignal) {
  return request(`/api/issues/${encodeURIComponent(id)}`, detail, { signal });
}
export function change(id: string, action: string, body: unknown) {
  return request(`/api/issues/${id}/${action}`, resultId, { body });
}
