import { Welcome } from '../src/features/Welcome';
import { RepairPreview } from '../src/features/RepairPreview';
import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  Image,
  Platform,
  ScrollView,
  Pressable,
  useWindowDimensions,
  StyleSheet,
  View,
} from 'react-native';
import { Text, TextInput } from '../src/features/locale';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '../src/auth/supabase';
import { Brand } from '../src/design/Brand';
import { Action, color, styles } from '../src/design/ui';

import { googleSignIn } from '../src/auth/google';

const credentials = z.object({
  email: z.email('Enter a valid email address.'),
  password: z.string().min(8, 'Enter at least eight characters.'),
});
export default function SignIn() {
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(credentials),
    defaultValues: { email: '', password: '' },
  });
  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [feedback, setFeedback] = useState<{
    message: string;
    error: boolean;
  }>();

  const submit = handleSubmit(async ({ email, password }) => {
    if (!supabase) return;
    setFeedback(undefined);
    try {
      const result =
        mode === 'signup'
          ? await supabase.auth.signUp({ email, password })
          : await supabase.auth.signInWithPassword({ email, password });
      if (result.error) throw result.error;
      if (!result.data.session)
        setFeedback({
          message: 'Check your email to confirm your account, then sign in.',
          error: false,
        });
    } catch (error) {
      setFeedback({
        message: error instanceof Error ? error.message : 'Please try again.',
        error: true,
      });
    }
  });

  const wide = useWindowDimensions().width >= 860;
  const [visible, setVisible] = useState(false);
  const signup = mode === 'signup';
  const [landing, setLanding] = useState(Platform.OS === 'web');
  if (landing)
    return (
      <SafeAreaView style={styles.safe}>
        <ScrollView>
          <Welcome signIn={() => setLanding(false)} />
        </ScrollView>
      </SafeAreaView>
    );

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[local.shell, wide && local.desktop]}
      >
        <View style={[local.panel, wide && local.split]}>
          <View style={[local.left, wide && local.leftWide]}>
            <View style={[local.brand, wide && local.brandWide]}>
              <Brand />
            </View>
            {!wide && (
              <Image
                source={require('../assets/city.jpg')}
                style={local.banner}
              />
            )}
            <View style={[local.form, wide && local.wideForm]}>
              <Text
                accessibilityRole="header"
                style={[local.title, wide && local.largeTitle]}
              >
                {signup ? 'Create an account' : 'Welcome back'}
              </Text>
              <Text style={local.intro}>
                {signup
                  ? 'Join your neighbours to report and track local issues.'
                  : 'Sign in to report local issues and track repairs.'}
              </Text>
              {!signup &&
                (Platform.OS === 'web' ? (
                  <Action
                    secondary
                    label="Back to overview"
                    onPress={() => setLanding(true)}
                  />
                ) : (
                  <RepairPreview />
                ))}
              {!supabase && (
                <View style={local.notice}>
                  <Ionicons
                    name="information-circle-outline"
                    size={20}
                    color={color.teal}
                  />
                  <Text
                    accessibilityLiveRegion="polite"
                    style={local.noticeText}
                  >
                    Sign-in is unavailable until the Supabase connection is
                    configured.
                  </Text>
                </View>
              )}
              <Text style={local.field}>Email address</Text>
              <Controller
                control={control}
                name="email"
                render={({ field }) => (
                  <>
                    <View style={local.inputBox}>
                      <Ionicons
                        name="mail-outline"
                        size={20}
                        color={color.muted}
                      />
                      <TextInput
                        accessibilityLabel="Email address"
                        placeholder="you@example.com"
                        editable={!!supabase}
                        style={local.input}
                        placeholderTextColor="#798987"
                        autoCapitalize="none"
                        autoCorrect={false}
                        keyboardType="email-address"
                        autoComplete="email"
                        value={field.value}
                        onBlur={field.onBlur}
                        onChangeText={field.onChange}
                      />
                    </View>
                    {errors.email && (
                      <Text style={styles.error}>{errors.email.message}</Text>
                    )}
                  </>
                )}
              />
              <Text style={local.field}>Password</Text>
              <Controller
                control={control}
                name="password"
                render={({ field }) => (
                  <>
                    <View style={local.inputBox}>
                      <Ionicons
                        name="lock-closed-outline"
                        size={19}
                        color={color.muted}
                      />
                      <TextInput
                        accessibilityLabel="Password"
                        placeholder={
                          signup
                            ? 'At least 8 characters'
                            : 'Enter your password'
                        }
                        editable={!!supabase}
                        style={local.input}
                        placeholderTextColor="#798987"
                        secureTextEntry={!visible}
                        onSubmitEditing={submit}
                        autoComplete={
                          mode === 'signup'
                            ? 'new-password'
                            : 'current-password'
                        }
                        value={field.value}
                        onBlur={field.onBlur}
                        onChangeText={field.onChange}
                      />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={
                          visible ? 'Hide password' : 'Show password'
                        }
                        onPress={() => setVisible(!visible)}
                        style={local.eye}
                      >
                        <Ionicons
                          name={visible ? 'eye-off-outline' : 'eye-outline'}
                          size={21}
                          color={color.muted}
                        />
                      </Pressable>
                    </View>
                    {errors.password && (
                      <Text style={styles.error}>
                        {errors.password.message}
                      </Text>
                    )}
                  </>
                )}
              />
              {feedback && (
                <Text
                  accessibilityLiveRegion="polite"
                  style={feedback.error ? styles.error : styles.body}
                >
                  {feedback.message}
                </Text>
              )}
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting || !supabase}
                onPress={submit}
                style={({ pressed }) => [
                  local.submit,
                  pressed && local.active,
                  (isSubmitting || !supabase) && styles.dim,
                ]}
              >
                <Text style={styles.actionText}>
                  {isSubmitting
                    ? 'Please wait…'
                    : signup
                      ? 'Create account'
                      : 'Sign in'}
                </Text>
                <Ionicons name="arrow-forward" size={20} color={color.white} />
              </Pressable>
              {supabase && process.env.EXPO_PUBLIC_GOOGLE_AUTH === 'true' && (
                <Action
                  secondary
                  label="Continue with Google"
                  onPress={() =>
                    void googleSignIn().catch((e) =>
                      setFeedback({ message: e.message, error: true }),
                    )
                  }
                />
              )}
              <Pressable
                accessibilityRole="button"
                disabled={isSubmitting}
                style={local.switchMode}
                onPress={() => {
                  setMode(signup ? 'signin' : 'signup');
                  setVisible(false);
                  setFeedback(undefined);
                }}
              >
                <Text style={local.prompt}>
                  {signup ? 'Already registered? ' : 'New to CivicTrace? '}
                  <Text style={local.switchText}>
                    {signup ? 'Sign in' : 'Create an account'}
                  </Text>
                </Text>
              </Pressable>
            </View>
          </View>
          {wide && (
            <View style={local.art}>
              <Image
                source={require('../assets/city.jpg')}
                style={local.illustration}
                accessibilityLabel="Illustration of a neighbourhood street with a marked location"
              />
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const local = StyleSheet.create({
  shell: { flexGrow: 1, backgroundColor: color.white },
  desktop: { padding: 18 },
  panel: { flexGrow: 1 },
  split: { flexDirection: 'row', minHeight: 640 },
  left: { flexGrow: 1 },
  leftWide: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 42,
    paddingVertical: 98,
  },
  brand: { paddingHorizontal: 24, paddingVertical: 18 },
  brandWide: {
    position: 'absolute',
    top: 22,
    left: 28,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  art: {
    width: '49%',
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: color.tint,
  },
  illustration: { position: 'absolute', width: '100%', height: '100%' },
  banner: { width: '100%', height: 164 },
  form: {
    alignSelf: 'center',
    width: '100%',
    maxWidth: 460,
    padding: 24,
    gap: 10,
  },
  wideForm: { maxWidth: 400, padding: 0 },
  title: {
    fontFamily: 'InterBold',
    fontSize: 33,
    letterSpacing: -1.4,
    color: color.navy,
  },
  largeTitle: { fontSize: 42, letterSpacing: -2 },
  intro: { ...styles.body, fontSize: 15, marginBottom: 14 },
  field: {
    fontFamily: 'InterSemibold',
    fontSize: 14,
    color: color.navy,
    marginTop: 9,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD6D3',
    paddingLeft: 16,
    gap: 12,
    backgroundColor: color.white,
  },
  input: {
    flex: 1,
    minWidth: 0,
    height: 52,
    color: color.ink,
    fontFamily: 'InterRegular',
    fontSize: 15,
  },
  eye: {
    width: 48,
    height: 52,
    justifyContent: 'center',
    alignItems: 'center',
  },
  submit: {
    ...styles.action,
    flexDirection: 'row',
    gap: 10,
    marginTop: 16,
    height: 54,
  },
  active: { backgroundColor: '#074A40' },
  notice: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: color.tint,
  },
  noticeText: {
    flex: 1,
    fontFamily: 'InterRegular',
    fontSize: 13,
    lineHeight: 19,
    color: color.navy,
  },
  switchMode: {
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  prompt: {
    fontFamily: 'InterRegular',
    fontSize: 14,
    color: color.muted,
    textAlign: 'center',
  },
  switchText: { fontFamily: 'InterSemibold', fontSize: 14, color: color.teal },
});
