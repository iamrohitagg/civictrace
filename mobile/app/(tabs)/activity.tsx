import { Text } from '../../src/features/locale';
import { View } from 'react-native';
import { useQuery } from '@tanstack/react-query';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { notices } from '@civictrace/contracts';
import { useAuth } from '../../src/auth/provider';
import { request } from '../../src/api/issues';
import { Action, Heading, ListPage, styles } from '../../src/design/ui';
import {
  Choices,
  Feedback,
  issueRowKey,
  renderIssueRow,
  useLanguage,
} from '../../src/features/common';
import { useIssuePages } from '../../src/features/useIssuePages';
export default function Activity() {
  const { scope = 'reported' } = useLocalSearchParams<{ scope?: string }>();
  const { session } = useAuth(),
    router = useRouter(),
    { t } = useLanguage();
  const { query: q, issues } = useIssuePages('activity', { scope });
  const n = useQuery({
    queryKey: ['notifications', session?.user.id],
    queryFn: ({ signal }) => request('/api/notifications', notices, { signal }),
  });
  return (
    <ListPage
      data={issues}
      keyExtractor={issueRowKey}
      renderItem={renderIssueRow}
      ListHeaderComponent={
        <View style={{ gap: 12 }}>
          <Heading label="CIVICTRACE" title={t('My activity', 'मेरी गतिविधि')} />
          <Choices
            values={['reported', 'contributed', 'subscribed', 'complaints']}
            selected={scope}
            onSelect={(value) => router.setParams({ scope: value })}
          />
          <Feedback busy={q.isPending} error={q.error?.message} />
        </View>
      }
      ListEmptyComponent={
        q.isSuccess ? <Text style={styles.body}>No cases here yet.</Text> : null
      }
      ListFooterComponent={
        <View style={{ gap: 12 }}>
          {q.hasNextPage && (
            <Action
              secondary
              label="Load more"
              disabled={q.isFetchingNextPage}
              onPress={() => void q.fetchNextPage()}
            />
          )}
          <Text style={styles.section}>{t('Notifications', 'सूचनाएँ')}</Text>
          <Feedback busy={n.isPending} error={n.error?.message} />
          {n.data?.length === 0 && (
            <Text style={styles.body}>
              Updates on subscribed cases appear here.
            </Text>
          )}
          {n.data?.map((e) => (
            <Action
              secondary
              key={e.id}
              label={e.label + ' · ' + new Date(e.created).toLocaleDateString()}
              onPress={() =>
                router.push({
                  pathname: '/issue/[id]',
                  params: { id: e.issue },
                })
              }
            />
          ))}
        </View>
      }
    />
  );
}
