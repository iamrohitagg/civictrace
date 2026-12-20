import type { PropsWithChildren } from 'react';
import {
  FlatList,
  type FlatListProps,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { Text } from '../features/locale';
import { SafeAreaView } from 'react-native-safe-area-context';

export const color = {
  navy: '#142D3A',
  teal: '#087F8C',
  background: '#F7F8F5',
  ink: '#172B35',
  muted: '#4B626A',
  line: '#DCE4DF',
  white: '#FFFFFF',
  error: '#A23031',
};

export function Page({ children }: PropsWithChildren) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function ListPage<T>(props: FlatListProps<T>) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <FlatList
        {...props}
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
      />
    </SafeAreaView>
  );
}

export function Heading({
  label,
  title,
  description,
}: {
  label: string;
  title: string;
  description?: string;
}) {
  return (
    <View style={styles.heading}>
      <Text style={styles.label}>{label}</Text>
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {description && <Text style={styles.body}>{description}</Text>}
    </View>
  );
}

export function Action({
  label,
  onPress,
  disabled,
  secondary,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.action,
        secondary && styles.secondary,
        (pressed || disabled) && styles.dim,
      ]}
    >
      <Text style={[styles.actionText, secondary && styles.secondaryText]}>
        {label}
      </Text>
    </Pressable>
  );
}

export const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: color.background },
  page: {
    flexGrow: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 36,
    gap: 20,
    width: '100%',
    maxWidth: 720,
    alignSelf: 'center',
  },
  heading: { gap: 9 },
  label: {
    fontFamily: 'InterSemibold',
    fontSize: 13,
    letterSpacing: 1.1,
    color: color.teal,
  },
  title: { fontFamily: 'InterBold', fontSize: 34, color: color.navy },
  section: { fontFamily: 'InterSemibold', fontSize: 19, color: color.ink },
  body: {
    fontFamily: 'InterRegular',
    fontSize: 16,
    lineHeight: 24,
    color: color.muted,
  },
  action: {
    minHeight: 48,
    borderRadius: 10,
    padding: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: color.teal,
  },
  actionText: { fontFamily: 'InterSemibold', fontSize: 15, color: color.white },
  secondary: {
    backgroundColor: color.white,
    borderWidth: 1,
    borderColor: color.line,
  },
  secondaryText: { color: color.navy },
  dim: { opacity: 0.55 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 8,
    backgroundColor: color.white,
    paddingHorizontal: 12,
    color: color.ink,
    fontFamily: 'InterRegular',
    fontSize: 16,
  },
  error: { color: color.error, fontFamily: 'InterRegular', fontSize: 15 },
});
