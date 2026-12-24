import { useState } from 'react';
import { Platform, View } from 'react-native';
import { Text } from '../../src/features/locale';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { stats, type Capture } from '@civictrace/contracts';
import { useAuth } from '../../src/auth/provider';
import { request } from '../../src/api/issues';
import { Action, Heading, Page, color, styles } from '../../src/design/ui';
import {
  Feedback,
  IssueRow,
  useLanguage,
  useTask,
} from '../../src/features/common';
import { locate } from '../../src/features/photos';
import { browserLocation, nearbyError } from '../../src/features/nearby';

export default function Home() {
  const { session } = useAuth(),
    { t } = useLanguage(),
    router = useRouter(),
    task = useTask();
  const [loc, setLoc] = useState<Capture['location']>();
  const q = useQuery({
    queryKey: ['home', session?.user.id, loc],
    queryFn: ({ signal }) =>
      request(
        `/api/home${loc ? '?lat=' + loc.latitude + '&lon=' + loc.longitude : ''}`,
        stats,
        { signal },
      ),
  });
  return (
    <Page>
      <Heading
        label="CIVICTRACE"
        title={t('Neighbourhood record', 'आपका पड़ोस')}
        description={
          loc
            ? loc.address || t('Within five kilometres', 'पाँच किलोमीटर के भीतर')
            : t('All reporting areas', 'सभी क्षेत्र')
        }
      />
      <Action
        label={t('Report an issue', 'समस्या दर्ज करें')}
        onPress={() => router.navigate('/report')}
      />
      <Action
        secondary
        label={t('Use my location', 'मेरा स्थान लें')}
        disabled={task.busy}
        onPress={() =>
          task.run(async () => {
            if (Platform.OS !== 'web') return setLoc(await locate());
            const { latitude, longitude, accuracy } = await browserLocation(t);
            setLoc({ latitude, longitude, accuracy, address: '' });
          })
        }
      />
      <Feedback
        busy={q.isPending || task.busy}
        error={
          task.error ||
          (loc && q.error ? nearbyError(q.error, t) : q.error?.message)
        }
      />
      {loc && (
        <Action
          secondary
          label={t('Show all areas', 'सभी क्षेत्र देखें')}
          onPress={() => task.run(async () => setLoc(undefined))}
        />
      )}
      {q.isError && (
        <Action
          secondary
          label={t('Retry', 'फिर कोशिश करें')}
          onPress={() => void q.refetch()}
        />
      )}
      {q.data && (
        <>
          <View
            style={{
              backgroundColor: color.navy,
              borderRadius: 18,
              padding: 18,
              flexDirection: 'row',
              gap: 12,
              flexWrap: 'wrap',
            }}
          >
            {[
              { value: q.data.open, label: t('Unresolved', 'लंबित') },
              {
                value: q.data.verified,
                label: t('Community verified', 'समुदाय द्वारा सत्यापित'),
              },
              {
                value: q.data.active,
                label: t('My active complaints', 'मेरी सक्रिय शिकायतें'),
              },
            ].map(({ value, label }) => (
              <View key={label} style={{ flex: 1, minWidth: 75, gap: 6 }}>
                <Text
                  style={{
                    color: color.white,
                    fontFamily: 'InterBold',
                    fontSize: 28,
                  }}
                >
                  {value}
                </Text>
                <Text
                  style={{
                    color: color.tint,
                    fontFamily: 'InterRegular',
                    fontSize: 13,
                    lineHeight: 19,
                  }}
                >
                  {label}
                </Text>
              </View>
            ))}
          </View>
          {q.data.active > 0 && (
            <Action
              secondary
              label={t('View my active complaints', 'मेरी सक्रिय शिकायतें देखें')}
              onPress={() =>
                router.navigate({
                  pathname: '/activity',
                  params: { scope: 'complaints' },
                })
              }
            />
          )}
          {[
            [t('Unresolved issues', 'लंबित मामले'), q.data.recent],
            [t('Recently verified', 'हाल के सत्यापित मामले'), q.data.resolved],
          ].map(
            ([title, issues]) =>
              typeof title === 'string' &&
              Array.isArray(issues) && (
                <View key={title}>
                  <Text style={styles.section}>{title}</Text>
                  {issues.length ? (
                    issues.map((i) => <IssueRow key={i.id} issue={i} />)
                  ) : (
                    <Text style={styles.body}>
                      {t(
                        'No cases in this area.',
                        'इस क्षेत्र में कोई मामला नहीं है।',
                      )}
                    </Text>
                  )}
                </View>
              ),
          )}
          <Text style={styles.section}>
            {t('Community activity', 'सामुदायिक गतिविधि')}
          </Text>
          {q.data.activity.map((e) => (
            <Text
              key={e.id}
              style={styles.body}
              onPress={() =>
                router.push({
                  pathname: '/issue/[id]',
                  params: { id: e.issue },
                })
              }
            >
              {e.label} · {new Date(e.created).toLocaleDateString()}
            </Text>
          ))}
        </>
      )}
    </Page>
  );
}
