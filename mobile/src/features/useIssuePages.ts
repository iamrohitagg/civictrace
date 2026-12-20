import { useMemo } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import { listIssues } from '../api/issues';
import { useAuth } from '../auth/provider';

export function useIssuePages(
  key: 'activity' | 'issues',
  filters: Record<string, string>,
  enabled = true,
) {
  const { session } = useAuth();
  const query = useInfiniteQuery({
    queryKey: [key, session?.user.id, filters],
    enabled: !!session && enabled,
    initialPageParam: null as string | null,
    queryFn: ({ pageParam, signal }) => listIssues(pageParam, signal, filters),
    getNextPageParam: (page) => page.nextCursor ?? undefined,
  });
  const issues = useMemo(
    () => query.data?.pages.flatMap((page) => page.items) ?? [],
    [query.data],
  );
  return { query, issues };
}
