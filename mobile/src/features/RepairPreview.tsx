import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { confirmationsRequired, reviewResult } from '@civictrace/contracts';
import { Action, color } from '../design/ui';
import { Text } from './locale';

type Choice = 'verify' | 'dispute';

export function RepairPreview({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(!!onClose);
  const [votes, setVotes] = useState<Choice[]>([]);
  if (!open)
    return (
      <Action
        secondary
        label="Try a repair review without signing in"
        onPress={() => setOpen(true)}
      />
    );
  const yes = votes.filter((v) => v === 'verify').length;
  const no = votes.length - yes;
  const result = reviewResult('verify', yes) ?? reviewResult('dispute', no);
  return (
    <View style={styles.panel}>
      <Text style={styles.title}>Was the footpath fixed?</Text>
      <Text style={styles.body}>
        Practice only · Nothing is saved or submitted.
      </Text>
      <Text style={styles.body}>
        A neighbour reports a repair. The new photo shows a replaced slab, but a
        gap remains at the curb. The person who proposed the repair cannot vote.
      </Text>
      <Text accessibilityLiveRegion="polite" style={styles.title}>
        {result ?? 'Resolution reported'} · {yes} verify · {no} dispute
      </Text>
      {result ? (
        <Text style={styles.body}>
          {result === 'Disputed'
            ? 'The repair is contested. The case needs another look.'
            : 'Residents agree on the repair. This does not establish official closure.'}
        </Text>
      ) : (
        <>
          <Text style={styles.body}>
            Decide as neighbour {votes.length + 1}. {confirmationsRequired}{' '}
            independent votes must agree.
          </Text>
          <Action
            label="Verify repair"
            onPress={() => setVotes([...votes, 'verify'])}
          />
          <Action
            secondary
            label="Dispute repair"
            onPress={() => setVotes([...votes, 'dispute'])}
          />
        </>
      )}
      {votes.length > 0 && (
        <Action secondary label="Start over" onPress={() => setVotes([])} />
      )}
      <Action
        secondary
        label="Close practice"
        onPress={() => {
          setVotes([]);
          setOpen(false);
          onClose?.();
        }}
      />
    </View>
  );
}
const styles = StyleSheet.create({
  panel: {
    padding: 16,
    gap: 12,
    borderRadius: 16,
    backgroundColor: color.tint,
  },
  title: {
    fontFamily: 'InterBold',
    fontSize: 18,
    lineHeight: 25,
    color: color.navy,
  },
  body: {
    fontFamily: 'InterRegular',
    fontSize: 16,
    lineHeight: 23,
    color: color.ink,
  },
});
