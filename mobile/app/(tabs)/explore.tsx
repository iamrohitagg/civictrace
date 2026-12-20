import { useState } from 'react';
import { Modal, Platform, ScrollView, View } from 'react-native';
import { Text, TextInput } from '../../src/features/locale';
import { SafeAreaView } from 'react-native-safe-area-context';
import { create } from 'zustand';
import {
  categories,
  severities,
  statuses,
  type Issue,
} from '@civictrace/contracts';
import * as Location from 'expo-location';
import { Action, Heading, ListPage, color, styles } from '../../src/design/ui';
import {
  Choices,
  Feedback,
  IssueRow,
  issueRowKey,
  renderIssueRow,
  useTask,
  useLanguage,
} from '../../src/features/common';
import CivicMap from '../../src/features/CivicMap';
import { useIssuePages } from '../../src/features/useIssuePages';
import { locate } from '../../src/features/photos';
const useFilters = create<{
  values: Record<string, string>;
  set: (key: string, value: string) => void;
}>((set) => ({
  values: {},
  set: (key, value) =>
    set((s) => {
      const values = { ...s.values };
      if (value === 'All' || !value) delete values[key];
      else values[key] = value;
      return { values };
    }),
}));
export default function Explore() {
  const filters = useFilters(),
    { t } = useLanguage(),
    task = useTask();
  const [map, setMap] = useState(false),
    [bounds, setBounds] = useState(''),
    [selected, setSelected] = useState<Issue>(),
    [panel, setPanel] = useState(false),
    [text, setText] = useState(''),
    [center, setCenter] = useState<[number, number]>(),
    [showUser, setShowUser] = useState(false);
  const params = { ...filters.values, ...(map && bounds ? { bounds } : {}) };
  const { query: q, issues } = useIssuePages(
    'issues',
    params,
    !map || !!bounds,
  );
  const controls = (
    <>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={text}
          onChangeText={setText}
          accessibilityLabel="Search by location"
          placeholder="Search a place or issue"
          onSubmitEditing={() => filters.set('q', text)}
        />
        <Action
          label="Search"
          disabled={task.busy}
          onPress={() =>
            task.run(async () => {
              if (map && text) {
                if (
                  !(await Location.requestForegroundPermissionsAsync()).granted
                )
                  throw new Error(
                    'Location permission is needed for place search.',
                  );
                const [place] = await Location.geocodeAsync(text);
                if (!place) throw new Error('Place not found.');
                setCenter([place.longitude, place.latitude]);
                filters.set('q', '');
              } else filters.set('q', text.trim());
            })
          }
        />
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Action secondary label="Filters" onPress={() => setPanel(true)} />
        {Platform.OS !== 'web' && (
          <Action
            secondary
            label={map ? 'List view' : 'Map view'}
            onPress={() => setMap(!map)}
          />
        )}
        {map && (
          <Action
            secondary
            label="My location"
            onPress={() =>
              task.run(async () => {
                const p = await locate();
                setShowUser(true);
                setCenter([p.longitude, p.latitude]);
              })
            }
          />
        )}
      </View>
      <Feedback
        busy={q.isPending || task.busy}
        error={q.error?.message || task.error}
      />
      {q.isError && (
        <Action secondary label="Retry" onPress={() => void q.refetch()} />
      )}
    </>
  );
  const modal = (
    <Modal
      visible={panel}
      presentationStyle="pageSheet"
      onRequestClose={() => setPanel(false)}
    >
      <SafeAreaView style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={styles.page}>
          <Text style={styles.title}>Filter issues</Text>
          {Object.entries({
            category: categories,
            severity: severities,
            status: statuses,
          }).map(([key, options]) => (
            <View key={key}>
              <Text style={styles.section}>{key}</Text>
              <Choices
                values={['All', ...options]}
                selected={filters.values[key] ?? 'All'}
                onSelect={(v) => filters.set(key, v)}
              />
            </View>
          ))}
          <Action label="Show results" onPress={() => setPanel(false)} />
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
  const more = q.hasNextPage && (
    <Action
      secondary
      label="Load more cases"
      disabled={q.isFetchingNextPage}
      onPress={() => void q.fetchNextPage()}
    />
  );
  if (map)
    return (
      <SafeAreaView
        edges={['top']}
        style={{ flex: 1, backgroundColor: color.background }}
      >
        <View style={{ padding: 12, gap: 6 }}>{controls}</View>
        <CivicMap
          issues={issues}
          center={center}
          showUser={showUser}
          onBounds={setBounds}
          onSelect={setSelected}
        />
        {selected && (
          <View style={{ padding: 14 }}>
            <IssueRow issue={selected} />
            <Action
              secondary
              label="Close preview"
              onPress={() => setSelected(undefined)}
            />
          </View>
        )}
        {more}
        {modal}
      </SafeAreaView>
    );
  return (
    <>
      <ListPage
        data={issues}
        keyExtractor={issueRowKey}
        renderItem={renderIssueRow}
        ListHeaderComponent={
          <View style={{ gap: 12 }}>
            <Heading
              label="CIVICTRACE"
              title={t('Explore civic issues', 'आसपास की समस्याएँ')}
            />
            {controls}
          </View>
        }
        ListEmptyComponent={
          q.isSuccess ? (
            <Text style={styles.body}>No cases match this search.</Text>
          ) : null
        }
        ListFooterComponent={more || null}
      />
      {modal}
    </>
  );
}
