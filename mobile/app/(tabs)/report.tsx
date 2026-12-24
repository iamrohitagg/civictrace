import { Platform, Image, View } from 'react-native';
import { useNetworkState } from 'expo-network';
import { useAuth } from '../../src/auth/provider';
import { saveDraft, readDraft, clearDraft } from '../../src/features/draft';
import { useRef, useState } from 'react';
import { Text, TextInput } from '../../src/features/locale';
import { useRouter } from 'expo-router';
import * as Crypto from 'expo-crypto';
import * as Haptics from 'expo-haptics';
import { useQueryClient } from '@tanstack/react-query';
import { z } from 'zod';
import * as c from '@civictrace/contracts';
import { change, request } from '../../src/api/issues';
import { Action, Heading, Page, styles } from '../../src/design/ui';
import {
  Feedback,
  Choices,
  useLanguage,
  useTask,
} from '../../src/features/common';
import {
  locate,
  Photos,
  Progress,
  usePhotoUpload,
  type LocalPhoto,
} from '../../src/features/photos';

export default function Report() {
  const { session } = useAuth();
  const network = useNetworkState();
  const user = session?.user.id;
  const router = useRouter();
  const queryClient = useQueryClient();
  const task = useTask();
  const { t } = useLanguage();
  const { progress, setProgress, uploadPhotos, clearUploads } =
    usePhotoUpload();

  const [draftNote, setDraftNote] = useState('');
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const [notes, setNotes] = useState('');
  const [capture, setCapture] = useState<c.Capture>();
  const [assessment, setAssessment] = useState<c.Assessment>();
  const [matches, setMatches] = useState<z.infer<typeof c.matches>>();
  const requestId = useRef('');

  // Retain the request ID so an interrupted submission can be retried safely.
  function persistDraft(accountId: string) {
    saveDraft(accountId, {
      photos,
      notes,
      requestId: requestId.current,
      capture,
      assessment,
    });
  }

  async function analyze() {
    setProgress('Locating this site…');
    const gps = photos.find((photo) => photo.gps)?.gps;
    const location = await locate(gps);
    const data = {
      location,
      description: notes,
      photos: await uploadPhotos(photos),
    };
    setProgress('Preparing report…');
    const result = await request('/api/issues/draft', c.assessment, {
      body: data,
    });
    setCapture(data);
    setAssessment(result);
    requestId.current = Crypto.randomUUID();
  }
  async function submit(id?: string) {
    if (!capture || !assessment) return;
    setProgress(id ? 'Attaching evidence…' : 'Creating issue…');
    if (user && Platform.OS !== 'web') persistDraft(user);
    const result = id
      ? await change(id, 'evidence', { photos: capture.photos })
      : await request('/api/issues', c.resultId, {
          body: { ...capture, assessment, requestId: requestId.current },
        });
    if (user && Platform.OS !== 'web') clearDraft(user);
    setDraftNote('');
    await queryClient.invalidateQueries();
    void Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success,
    ).catch(() => {});
    setMatches(undefined);
    setCapture(undefined);
    setAssessment(undefined);
    setPhotos([]);
    setNotes('');
    clearUploads();
    router.push({ pathname: '/issue/[id]', params: { id: result.id } });
  }
  return (
    <Page>
      <Heading
        label={t('NEW CASE', 'नई समस्या')}
        title={
          matches
            ? t('Check for an existing case', 'मिलती समस्याएँ देखें')
            : assessment
              ? t('Review your report', 'आकलन की समीक्षा')
              : t('Report an issue', 'समस्या दर्ज करें')
        }
      />
      {!assessment && (
        <>
          <Photos value={photos} onChange={setPhotos} disabled={task.busy} />
          <TextInput
            style={styles.input}
            accessibilityLabel="Site notes"
            placeholder={t(
              'What did you notice? (optional)',
              'आपने क्या देखा? (वैकल्पिक)',
            )}
            multiline
            value={notes}
            maxLength={2000}
            onChangeText={setNotes}
          />
          <Text style={styles.body}>
            {t(
              'The first available photo GPS sets the site. Without it, prepare the report at the site using current GPS.',
              'पहली उपलब्ध फ़ोटो का GPS इस्तेमाल होगा। GPS न होने पर घटनास्थल पर रिपोर्ट तैयार करें।',
            )}
          </Text>
          <Action
            label={t('Prepare report', 'रिपोर्ट तैयार करें')}
            disabled={task.busy || !photos.length}
            onPress={() => task.run(analyze)}
          />
        </>
      )}
      {assessment && !matches && (
        <>
          <Text style={styles.body}>
            {capture?.location.address ||
              [capture?.location.latitude, capture?.location.longitude].join(
                ', ',
              )}{' '}
            ·{' '}
            {capture?.location.accuracy != null
              ? 'GPS ±' + Math.round(capture.location.accuracy) + ' m'
              : 'GPS accuracy unavailable'}
          </Text>
          <Text style={styles.section}>Category</Text>
          <Choices
            values={c.categories}
            selected={assessment.category}
            onSelect={(category) => {
              const previous = c.reportDefaults[assessment.category];
              const defaults = c.reportDefaults[category];
              setAssessment({
                ...assessment,
                category,
                title:
                  assessment.title === assessment.category ||
                  assessment.title.startsWith(assessment.category + ' · ')
                    ? [category, capture?.location.address]
                        .filter(Boolean)
                        .join(' · ')
                        .slice(0, 160)
                    : assessment.title,
                description:
                  assessment.description ===
                  assessment.category + ' reported at this location.'
                    ? category + ' reported at this location.'
                    : assessment.description,
                impact:
                  assessment.impact === previous.impact
                    ? defaults.impact
                    : assessment.impact,
                department:
                  assessment.department === previous.department
                    ? defaults.department
                    : assessment.department,
              });
            }}
          />
          <Text style={styles.section}>Visible severity</Text>
          <Choices
            values={c.severities}
            selected={assessment.severity}
            onSelect={(severity) => setAssessment({ ...assessment, severity })}
          />
          <Text style={styles.body}>
            Choose the correct category and severity. Check the suggested impact
            and department before continuing.
          </Text>
          {(['title', 'description', 'impact', 'department'] as const).map(
            (field) => (
              <View key={field} style={{ gap: 5 }}>
                <Text style={styles.label}>{field.toUpperCase()}</Text>
                <TextInput
                  accessibilityLabel={field}
                  editable={!task.busy}
                  style={styles.input}
                  multiline
                  value={assessment[field]}
                  onChangeText={(v) =>
                    setAssessment({ ...assessment, [field]: v })
                  }
                />
              </View>
            ),
          )}
          <Action
            label="Find similar reports"
            disabled={task.busy}
            onPress={() =>
              task.run(async () => {
                if (!c.assessment.safeParse(assessment).success)
                  throw new Error(
                    'Complete the assessment fields before continuing.',
                  );
                setProgress('Comparing nearby reports…');
                setMatches(
                  await request('/api/issues/find-duplicates', c.matches, {
                    body: { ...capture, assessment },
                  }),
                );
              })
            }
          />
          <Action
            secondary
            label="Change photographs"
            disabled={task.busy}
            onPress={() => setAssessment(undefined)}
          />
        </>
      )}
      {matches && (
        <>
          <Text style={styles.body}>
            {matches.length
              ? 'Compare the photographs and history before choosing a case.'
              : 'No nearby matching cases were found.'}
          </Text>
          {matches.map((m) => (
            <View key={m.issue.id} style={{ gap: 10 }}>
              {m.issue.coverUrl && (
                <Image
                  source={{ uri: m.issue.coverUrl }}
                  style={{ width: '100%', height: 170, borderRadius: 8 }}
                />
              )}
              <Text style={styles.label}>
                {m.distance} m · {m.issue.status} · {m.issue.supporters}{' '}
                supporters
              </Text>
              <Text style={styles.section}>{m.issue.title}</Text>
              <Text style={styles.body}>{m.reason}</Text>
              {m.history.map((h, i) => (
                <Text key={i} style={styles.body}>
                  {h}
                </Text>
              ))}
              <Action
                label="Add my evidence to this case"
                disabled={task.busy}
                onPress={() => task.run(() => submit(m.issue.id))}
              />
            </View>
          ))}
          <Action
            label="Create a separate issue"
            disabled={task.busy}
            onPress={() => task.run(() => submit())}
          />
          <Action
            secondary
            label="Edit assessment"
            disabled={task.busy}
            onPress={() => setMatches(undefined)}
          />
        </>
      )}
      {network.isConnected === false && (
        <Text style={styles.body}>Offline · save this report as a draft.</Text>
      )}
      {Platform.OS !== 'web' && user && (
        <>
          <Action
            secondary
            label="Save offline draft"
            disabled={task.busy}
            onPress={() =>
              task.run(async () => {
                persistDraft(user);
                setDraftNote('Draft saved on this device.');
              })
            }
          />
          <Action
            secondary
            label="Restore saved draft"
            disabled={task.busy}
            onPress={() =>
              task.run(async () => {
                const savedDraft = await readDraft(user);
                setPhotos(savedDraft.photos);
                setNotes(savedDraft.notes);
                setCapture(savedDraft.capture);
                setAssessment(savedDraft.assessment);
                requestId.current = savedDraft.requestId;
                setMatches(undefined);
                setDraftNote('Draft restored.');
              })
            }
          />
          {!!draftNote && <Text style={styles.body}>{draftNote}</Text>}
        </>
      )}
      {task.busy && <Progress message={progress} />}
      <Feedback {...task} />
    </Page>
  );
}
