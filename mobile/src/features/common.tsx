import { memo, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, View } from 'react-native';
import { Text } from './locale';
import { useRouter } from 'expo-router';
import type { Issue } from '@civictrace/contracts';
import { color, styles } from '../design/ui';
import { useAuth } from '../auth/provider';
export function useLanguage() {
  const { session } = useAuth();
  const lang = session?.user.user_metadata.language === 'hi' ? 'hi' : 'en';
  return {
    lang,
    t: (en: string, hi: string) => (lang === 'hi' ? hi : en),
  } as const;
}
export function useTask() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // A ref blocks repeated taps immediately, before React renders the busy state.
  const lock = useRef(false);
  async function run(job: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      await job();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Please try again.');
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { busy, error, run };
}
export function Feedback({ busy, error }: { busy?: boolean; error?: string }) {
  return (
    <>
      {busy && <ActivityIndicator color={color.teal} />}
      {!!error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
    </>
  );
}
export const IssueRow = memo(function IssueRow({ issue }: { issue: Issue }) {
  const router = useRouter();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() =>
        router.push({ pathname: '/issue/[id]', params: { id: issue.id } })
      }
      style={{
        flexDirection: 'row',
        gap: 14,
        padding: 14,
        alignItems: 'center',
        marginTop: 12,
        borderRadius: 16,
        backgroundColor: color.white,
        borderWidth: 1,
        borderColor: color.line,
      }}
    >
      {issue.coverUrl && (
        <Image
          source={{ uri: issue.coverUrl }}
          resizeMethod="resize"
          style={{ width: 88, height: 96, borderRadius: 11 }}
        />
      )}
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={styles.label}>{issue.status}</Text>
        <Text style={styles.section} numberOfLines={2}>
          {issue.title}
        </Text>
        <Text style={styles.body} numberOfLines={2}>
          {issue.address || issue.category}
        </Text>
      </View>
    </Pressable>
  );
});
export const issueRowKey = (issue: Issue) => issue.id;
export const renderIssueRow = ({ item }: { item: Issue }) => (
  <IssueRow issue={item} />
);

export function Choices<T extends string>({
  values,
  selected,
  onSelect,
}: {
  values: readonly T[];
  selected: string;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {values.map((v) => (
        <Pressable
          key={v}
          accessibilityRole="button"
          accessibilityState={{ selected: selected === v }}
          onPress={() => onSelect(v)}
          style={{
            minHeight: 48,
            justifyContent: 'center',
            paddingHorizontal: 10,
            borderRadius: 16,
            borderWidth: 1,
            borderColor: selected === v ? color.navy : color.line,
            backgroundColor: selected === v ? color.navy : color.white,
          }}
        >
          <Text style={{ color: selected === v ? color.white : color.ink }}>
            {v}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
