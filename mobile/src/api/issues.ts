import { page, detail, resultId } from '@civictrace/contracts';
import { supabase } from '../auth/supabase';
import { createApi } from './client';
export type { Issue } from '@civictrace/contracts';

// Metro runs on port 3000 in development. The deployed website shares its API origin.
const browserApi =
  typeof window !== 'undefined' && window.location?.origin
    ? __DEV__
      ? 'http://localhost:3001'
      : window.location.origin
    : undefined;

export const request = createApi(
  process.env.EXPO_PUBLIC_API_URL || browserApi,
  async () => {
    const result = await supabase?.auth.getSession();
    return result?.data.session?.access_token;
  },
);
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
