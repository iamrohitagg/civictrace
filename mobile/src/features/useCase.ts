import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import { getIssue } from '../api/issues';
import { useAuth } from '../auth/provider';
export function useCase() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ['issue', session?.user.id, id],
    queryFn: ({ signal }) => getIssue(id, signal),
  });
  // Case changes can also affect discovery, activity, and notification lists.
  return { id, query, refresh: () => cache.invalidateQueries() };
}
