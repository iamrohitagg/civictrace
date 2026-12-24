import { proposalStates, reviewEligible } from '@civictrace/contracts';
import { useState } from 'react';
import { Image, View } from 'react-native';
import { Text } from '../../../src/features/locale';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Action, Heading, Page, color, styles } from '../../../src/design/ui';
import { change } from '../../../src/api/issues';
import { Feedback, useTask, useLanguage } from '../../../src/features/common';
import {
  Photos,
  Progress,
  usePhotoUpload,
  type LocalPhoto,
} from '../../../src/features/photos';
import { useCase } from '../../../src/features/useCase';

function Compare({ before, after }: { before: string; after: string }) {
  const [width, setWidth] = useState(300),
    [ratio, setRatio] = useState(0.5);
  return (
    <View
      accessibilityRole="adjustable"
      accessible
      accessibilityLabel="Before and after photo comparison"
      accessibilityValue={{ min: 0, max: 100, now: Math.round(ratio * 100) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(e) =>
        setRatio(
          Math.max(
            0,
            Math.min(
              1,
              ratio + (e.nativeEvent.actionName === 'increment' ? 0.1 : -0.1),
            ),
          ),
        )
      }
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      onStartShouldSetResponder={() => true}
      onResponderMove={(e) =>
        setRatio(Math.max(0, Math.min(1, e.nativeEvent.locationX / width)))
      }
      onResponderGrant={(e) =>
        setRatio(Math.max(0, Math.min(1, e.nativeEvent.locationX / width)))
      }
      style={{
        height: 260,
        overflow: 'hidden',
        borderRadius: 10,
        backgroundColor: color.navy,
      }}
    >
      <View pointerEvents="none" style={{ flex: 1 }}>
        <Image source={{ uri: after }} style={{ width, height: 260 }} />
        <View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            width: ratio * width,
            height: 260,
            overflow: 'hidden',
            borderRightWidth: 3,
            borderColor: 'white',
          }}
        >
          <Image source={{ uri: before }} style={{ width, height: 260 }} />
        </View>
        <View
          style={{
            position: 'absolute',
            bottom: 8,
            left: 8,
            right: 8,
            flexDirection: 'row',
            justifyContent: 'space-between',
          }}
        >
          {['Before', 'After'].map((s) => (
            <Text
              key={s}
              style={{
                backgroundColor: color.navy,
                color: 'white',
                padding: 6,
              }}
            >
              {s}
            </Text>
          ))}
        </View>
      </View>
    </View>
  );
}
export default function Resolution() {
  const { id, query, refresh } = useCase();
  const issue = query.data;
  const { t } = useLanguage();
  const task = useTask();
  const { progress, uploadPhotos } = usePhotoUpload();
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const vote = (decision: string) =>
    task.run(async () => {
      await change(id, 'resolution-vote', {
        reviewId: issue?.review?.id,
        decision,
      });
      await refresh();
    });
  return (
    <Page>
      <Heading
        label="SITE VERIFICATION"
        title="Has the issue been resolved?"
        description={issue?.title}
      />
      <Feedback busy={query.isPending} error={query.error?.message} />
      {issue && (
        <>
          {issue.coverUrl && (photos[0] || issue.review) && (
            <Compare
              before={issue.coverUrl}
              after={photos[0]?.uri ?? issue.review!.photoUrl}
            />
          )}
          {issue.review && !photos.length && (
            <Animated.View entering={FadeIn.duration(240)} style={{ gap: 8 }}>
              <Text style={styles.section}>
                {issue.status === 'Resolution reported'
                  ? issue.review.outcome
                  : issue.status}
              </Text>
              {issue.review.confidence !== undefined && (
                <Text style={styles.label}>
                  Historical AI estimate ·{' '}
                  {Math.round(issue.review.confidence * 100)}%
                </Text>
              )}
              <Text style={styles.body}>{issue.review.changes}</Text>
              <Text style={styles.body}>
                Evidence limitations · {issue.review.limitations}
              </Text>
              <Text style={styles.body} accessibilityLiveRegion="polite">
                {issue.status === 'Resolution reported' &&
                  t(
                    `${issue.votes.verify} of ${issue.votes.required} confirmations · `,
                    `${issue.votes.required} में से ${issue.votes.verify} पुष्टियाँ · `,
                  )}
                {['Resolution reported', 'Community verified'].includes(
                  issue.status,
                ) &&
                  t(
                    `${issue.votes.dispute} of ${issue.votes.required} disputes`,
                    `${issue.votes.required} में से ${issue.votes.dispute} आपत्तियाँ`,
                  )}
                {['Disputed', 'Community verified'].includes(issue.status) &&
                  t(
                    `  ${issue.votes.reopen} of ${issue.votes.required} reopen votes`,
                    `  पुनः खोलने के लिए ${issue.votes.required} में से ${issue.votes.reopen} मत`,
                  )}
              </Text>
              {issue.canVote && (
                <>
                  {issue.status === 'Resolution reported' &&
                    reviewEligible(issue.review.outcome) && (
                      <Action
                        label="I confirm the site is resolved"
                        disabled={task.busy || issue.votes.mine === 'verify'}
                        onPress={() => vote('verify')}
                      />
                    )}
                  {['Resolution reported', 'Community verified'].includes(
                    issue.status,
                  ) && (
                    <Action
                      secondary
                      label="Dispute this resolution"
                      disabled={task.busy || issue.votes.mine === 'dispute'}
                      onPress={() => vote('dispute')}
                    />
                  )}
                  {['Disputed', 'Community verified'].includes(
                    issue.status,
                  ) && (
                    <Action
                      secondary
                      label="Reopen case"
                      disabled={task.busy || issue.votes.mine === 'reopen'}
                      onPress={() => vote('reopen')}
                    />
                  )}
                </>
              )}
            </Animated.View>
          )}
          {proposalStates.includes(issue.status) && (
            <>
              <Text style={styles.body}>
                Photograph the same site from the original angle. An independent
                citizen can confirm a proposed repair.
              </Text>
              <Photos
                value={photos}
                onChange={setPhotos}
                disabled={task.busy}
              />
              <Action
                label="Submit repair for review"
                disabled={task.busy || !photos.length}
                onPress={() =>
                  task.run(async () => {
                    await change(id, 'verify-resolution', {
                      photos: await uploadPhotos(photos),
                    });
                    setPhotos([]);
                    await refresh();
                  })
                }
              />
            </>
          )}
        </>
      )}
      {task.busy && <Progress message={progress} />}
      <Feedback {...task} />
    </Page>
  );
}
