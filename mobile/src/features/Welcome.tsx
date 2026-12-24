import { Image, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useState } from 'react';
import { Brand } from '../design/Brand';
import { Action, color, styles } from '../design/ui';
import { Text } from './locale';
import { RepairPreview } from './RepairPreview';

const stages = [
  [
    'Report',
    'A resident photographs a broken slab. Neighbours can add evidence to the same case.',
  ],
  [
    'File',
    'The resident prepares a Hindi or English complaint, sends it to the authority and records the reference.',
  ],
  [
    'Compare',
    'A new photo shows a replacement slab. The person proposing the repair cannot vote on it.',
  ],
  [
    'Review',
    'Two independent neighbours must agree. They can dispute a repair or reopen a case.',
  ],
];

export function Welcome({ signIn }: { signIn: () => void }) {
  const wide = useWindowDimensions().width >= 900;
  const [practice, setPractice] = useState(false);
  return (
    <View style={[s.page, wide && { paddingHorizontal: 42 }]}>
      <View style={s.header}>
        <Brand />
        <Action secondary label="Sign in" onPress={signIn} />
      </View>
      <View style={[s.hero, wide && s.row]}>
        <View style={[s.copy, wide && { flex: 4 }]}>
          {practice ? (
            <RepairPreview onClose={() => setPractice(false)} />
          ) : (
            <>
              <Text style={styles.label}>NEIGHBOURHOOD REPAIR TRACKER</Text>
              <Text
                accessibilityRole="header"
                style={[s.title, wide && s.large]}
              >
                Was the footpath actually fixed?
              </Text>
              <Text style={s.body}>
                Photograph the problem, prepare a complaint and let neighbours
                check the repair. Keep the evidence together from the first
                report to the final vote.
              </Text>
              <View style={s.buttons}>
                <Action
                  label="Try a repair review"
                  onPress={() => setPractice(true)}
                />
                <Action secondary label="Report an issue" onPress={signIn} />
              </View>
              <Text style={s.note}>
                Try the example without an account. Real reports require
                sign-in.
              </Text>
            </>
          )}
        </View>
        <View style={[s.photo, wide && { flex: 5 }]}>
          <View style={s.image}>
            <Image
              accessibilityLabel="Illustrated comparison of a shattered footpath slab on the left and a new slab with a narrow gap on the right"
              source={require('../../assets/footpath-practice.jpg')}
              style={{ width: '100%', height: '100%' }}
            />
          </View>
          <View style={s.badges}>
            <Text style={s.badge}>Before</Text>
            <Text style={s.badge}>Repair proposed</Text>
          </View>
          <Text style={s.note}>
            Illustrative case · AI-generated images · No official record
          </Text>
        </View>
      </View>
      <View style={s.timeline}>
        <Text style={styles.section} accessibilityRole="header">
          How a case moves forward
        </Text>
        <View style={[s.steps, wide && s.row]}>
          {stages.map(([label, detail], i) => (
            <View key={label} style={[s.step, wide && { flex: 1 }]}>
              <View style={s.line}>
                <Text style={s.number}>{i + 1}</Text>
                <Text style={styles.section}>{label}</Text>
              </View>
              <Text style={styles.body}>{detail}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  );
}
const s = StyleSheet.create({
  page: {
    width: '100%',
    maxWidth: 1320,
    alignSelf: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 50,
    gap: 36,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  hero: { gap: 32 },
  row: { flexDirection: 'row' },
  copy: { gap: 18, justifyContent: 'center' },
  title: {
    fontFamily: 'InterBold',
    fontSize: 39,
    lineHeight: 44,
    letterSpacing: -1.6,
    color: color.navy,
  },
  large: { fontSize: 54, lineHeight: 59, letterSpacing: -2 },
  body: {
    fontFamily: 'InterRegular',
    fontSize: 18,
    lineHeight: 28,
    color: color.muted,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  note: {
    fontFamily: 'InterRegular',
    fontSize: 14,
    lineHeight: 21,
    color: color.muted,
  },
  photo: { gap: 10, alignSelf: 'center', width: '100%' },
  image: {
    width: '100%',
    overflow: 'hidden',
    aspectRatio: 1.5,
    borderRadius: 22,
  },
  badges: {
    position: 'absolute',
    top: 14,
    left: 14,
    right: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  badge: {
    fontFamily: 'InterSemibold',
    fontSize: 13,
    color: color.white,
    backgroundColor: color.navy,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 20,
  },
  timeline: {
    gap: 20,
    borderTopWidth: 1,
    borderColor: color.line,
    paddingTop: 24,
  },
  steps: { gap: 22 },
  step: { gap: 10 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  number: {
    color: color.teal,
    fontFamily: 'InterBold',
    backgroundColor: color.tint,
    borderRadius: 16,
    width: 32,
    lineHeight: 32,
    textAlign: 'center',
  },
});
