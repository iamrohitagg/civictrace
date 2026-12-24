import { evidenceLabel } from '../../src/features/provenance';
import { Image, Linking, Share, View } from 'react-native';
import CivicMap from '../../src/features/CivicMap';
import { priorityExplanation } from '../../src/features/priority';
import { useState } from 'react';
import { Text, TextInput } from '../../src/features/locale';
import { useRouter } from 'expo-router';
import { Action, Heading, Page, styles } from '../../src/design/ui';
import { Feedback, useLanguage, useTask } from '../../src/features/common';
import { useCase } from '../../src/features/useCase';
import { change } from '../../src/api/issues';
export default function Detail() {
  const { lang } = useLanguage();
  const { id, query, refresh } = useCase(),
    d = query.data,
    task = useTask(),
    router = useRouter();
  const [flag, setFlag] = useState(false),
    [reason, setReason] = useState(''),
    [notice, setNotice] = useState('');
  const mutate = (action: string, body: unknown = {}) =>
    task.run(async () => {
      await change(id, action, body);
      await refresh();
    });
  if (!d)
    return (
      <Page>
        <Feedback busy={query.isPending} error={query.error?.message} />
        <Action label="Retry" onPress={() => void query.refetch()} />
      </Page>
    );
  return (
    <Page>
      <Heading
        label={d.category}
        title={d.title}
        description={d.location.address}
      />
      <Text style={styles.label}>
        {d.status} · {new Date(d.created).toLocaleDateString()}
      </Text>
      {d.coverUrl && (
        <Image
          source={{ uri: d.coverUrl }}
          style={{ width: '100%', aspectRatio: 1.45, borderRadius: 8 }}
        />
      )}
      <Text style={styles.body}>{d.description}</Text>
      <Text style={styles.section}>{d.severity} visible severity</Text>
      <Text style={styles.body}>{d.impact}</Text>
      <Text style={styles.body}>
        {d.supporters} supporting citizens · Suggested authority: {d.department}
      </Text>
      <Text style={styles.body}>{priorityExplanation(d)}</Text>
      <View style={{ height: 160, borderRadius: 8, overflow: 'hidden' }}>
        <CivicMap
          issues={[d]}
          center={[d.location.longitude, d.location.latitude]}
          onBounds={() => {}}
          onSelect={() => {}}
        />
      </View>
      <Action
        secondary
        label="View location on map"
        onPress={() =>
          void Linking.openURL(
            `https://www.openstreetmap.org/?mlat=${d.location.latitude}&mlon=${d.location.longitude}#map=17/${d.location.latitude}/${d.location.longitude}`,
          )
        }
      />
      <Action
        label={
          d.confirmed ? 'Presence confirmed' : 'Confirm the issue still exists'
        }
        disabled={task.busy || d.confirmed}
        onPress={() => mutate('confirm')}
      />
      <Action
        secondary
        label="Add supporting photographs"
        onPress={() =>
          router.push({ pathname: '/case/[id]/evidence', params: { id } })
        }
      />
      <Action
        secondary
        label={
          d.subscribed ? 'Unsubscribe from updates' : 'Subscribe to updates'
        }
        disabled={task.busy}
        onPress={() => mutate('subscribe', { enabled: !d.subscribed })}
      />
      <Text style={styles.section}>Evidence record</Text>
      {d.evidence.map((e) => (
        <View key={e.id} style={{ gap: 6 }}>
          <Text style={styles.label}>
            {e.kind} · {evidenceLabel(e, lang === 'hi')}
          </Text>
          <Image
            source={{ uri: e.url }}
            style={{ width: '100%', height: 160, borderRadius: 6 }}
          />
        </View>
      ))}
      <Action
        label="Complaints and references"
        onPress={() =>
          router.push({ pathname: '/case/[id]/complaints', params: { id } })
        }
      />
      <Action
        label="Review resolution evidence"
        onPress={() =>
          router.push({ pathname: '/case/[id]/resolution', params: { id } })
        }
      />
      <Text style={styles.section}>Case history</Text>
      <Text style={styles.body}>
        {Math.floor((Date.now() - Date.parse(d.created)) / 86400000)} days since
        report
      </Text>
      {d.events.map((e, i) => (
        <Text key={i} style={styles.body}>
          {new Date(e.created).toLocaleString()} · {e.label}
        </Text>
      ))}
      <Action
        secondary
        label="Share issue"
        onPress={() =>
          task.run(async () => {
            await Share.share({
              message: `${d.title}\n${d.address ?? ''}\n${d.status}\ncivictrace://issue/${id}`,
            });
          })
        }
      />
      <Action
        secondary
        label="Report inappropriate content"
        onPress={() => setFlag(!flag)}
      />
      {flag && (
        <>
          <TextInput
            accessibilityLabel="Reason for report"
            style={styles.input}
            value={reason}
            placeholder="Describe the concern"
            onChangeText={setReason}
          />
          <Action
            label="Send moderation report"
            disabled={task.busy || reason.trim().length < 3}
            onPress={() =>
              task.run(async () => {
                await change(id, 'flag', { reason });
                setNotice('Moderation report recorded.');
                setFlag(false);
              })
            }
          />
        </>
      )}
      {notice && <Text style={styles.body}>{notice}</Text>}
      <Feedback {...task} />
    </Page>
  );
}
