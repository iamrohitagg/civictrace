import { useState } from 'react';
import { Linking, Share, View } from 'react-native';
import { Text, TextInput } from '../../../src/features/locale';
import * as Clipboard from 'expo-clipboard';
import { exportComplaint } from '../../../src/features/pdf';
import { change } from '../../../src/api/issues';
import { Action, Heading, Page, styles } from '../../../src/design/ui';
import {
  Choices,
  Feedback,
  useLanguage,
  useTask,
} from '../../../src/features/common';
import { chooseAck, uploadAck } from '../../../src/features/acknowledgement';
import { useCase } from '../../../src/features/useCase';
export default function Complaints() {
  const { id, query, refresh } = useCase();
  const issue = query.data;
  const task = useTask();
  const { lang } = useLanguage();
  const [language, setLanguage] = useState<'en' | 'hi'>(lang);
  const [selected, setSelected] = useState('');
  const [reference, setReference] = useState('');
  const [ack, setAck] = useState<Awaited<ReturnType<typeof chooseAck>>>();
  const [notice, setNotice] = useState('');

  // Each complaint has its own official reference and attachment.
  function selectComplaint(complaintId: string) {
    setSelected(complaintId);
    setReference('');
    setAck(undefined);
  }

  async function generate(action: string) {
    const result = await change(id, action, { language });
    await refresh();
    selectComplaint(result.id);
  }
  const current =
    issue?.complaints.find((c) => c.id === selected) ?? issue?.complaints[0];
  return (
    <Page>
      <Heading
        label="FORMAL COMPLAINT"
        title="Complaint record"
        description={issue?.title}
      />
      <Feedback busy={query.isPending} error={query.error?.message} />
      {issue && (
        <>
          <Choices
            values={['English', 'हिन्दी']}
            selected={language === 'hi' ? 'हिन्दी' : 'English'}
            onSelect={(s) => setLanguage(s === 'English' ? 'en' : 'hi')}
          />
          <Action
            label="Prepare complaint"
            disabled={task.busy}
            onPress={() => task.run(() => generate('complaints'))}
          />
          {issue.complaints.some((item) => item.mine && item.reference) &&
            issue.status !== 'Community verified' && (
              <Action
                secondary
                label="Prepare escalation draft"
                disabled={task.busy}
                onPress={() => task.run(() => generate('escalate'))}
              />
            )}
          {issue.complaints.map((c) => (
            <Action
              key={c.id}
              secondary
              label={
                new Date(c.created).toLocaleString() +
                ' · ' +
                (c.reference ?? 'Draft') +
                ' · ' +
                c.language.toUpperCase()
              }
              onPress={() => selectComplaint(c.id)}
            />
          ))}
          {current && (
            <View style={{ gap: 12 }}>
              <Text selectable style={styles.body}>
                {current.body}
              </Text>
              <Action
                secondary
                label="Copy draft"
                onPress={() =>
                  task.run(async () => {
                    await Clipboard.setStringAsync(current.body);
                    setNotice('Copied to clipboard.');
                  })
                }
              />
              <Action
                secondary
                label="Share draft"
                onPress={() =>
                  task.run(async () => {
                    await Share.share({ message: current.body });
                  })
                }
              />
              <Action
                secondary
                label="Save PDF"
                onPress={() =>
                  task.run(() => exportComplaint(current, issue.evidence, true))
                }
              />
              <Action
                secondary
                label="Share PDF"
                onPress={() =>
                  task.run(() =>
                    exportComplaint(current, issue.evidence, false),
                  )
                }
              />
              {current.reference && (
                <Text style={styles.section}>
                  Official reference · {current.reference}
                </Text>
              )}
              {current.ackUrl && (
                <Action
                  secondary
                  label="Open acknowledgement"
                  onPress={() => void Linking.openURL(current.ackUrl!)}
                />
              )}
              {current.mine && !current.reference && (
                <>
                  <Text style={styles.section}>
                    Record an official submission
                  </Text>
                  <Text style={styles.body}>
                    Submit through the authority’s own channel, then enter its
                    reference and an optional JPEG or PDF acknowledgement.
                  </Text>
                  <TextInput
                    style={styles.input}
                    accessibilityLabel="Official complaint reference"
                    placeholder="Official reference number"
                    value={reference}
                    maxLength={150}
                    onChangeText={setReference}
                  />
                  <Action
                    secondary
                    label="Choose acknowledgement document"
                    disabled={task.busy}
                    onPress={() =>
                      task.run(async () => {
                        const file = await chooseAck();
                        if (file) setAck(file);
                      })
                    }
                  />
                  {ack && (
                    <>
                      <Text style={styles.body}>{ack.name}</Text>
                      <Action
                        secondary
                        label="Clear attachment"
                        onPress={() => setAck(undefined)}
                      />
                    </>
                  )}
                  <Action
                    label="Record reference"
                    disabled={!reference.trim() || task.busy}
                    onPress={() =>
                      task.run(async () => {
                        await change(id, `complaints/${current.id}/submit`, {
                          reference,
                          ack: ack ? await uploadAck(ack) : undefined,
                        });
                        await refresh();
                        setNotice('Official reference recorded.');
                      })
                    }
                  />
                </>
              )}
            </View>
          )}
        </>
      )}
      {!!notice && <Text style={styles.body}>{notice}</Text>}
      <Feedback {...task} />
    </Page>
  );
}
