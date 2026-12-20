import { zodResolver } from '@hookform/resolvers/zod';
import { Controller, useForm } from 'react-hook-form';
import { StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../src/features/locale';
import { useState } from 'react';
import { z } from 'zod';
import { supabase } from '../src/auth/supabase';
import { Action, Heading, Page, color, styles } from '../src/design/ui';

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

  return (
    <Page>
      <View style={local.intro}>
        <Text style={local.wordmark}>CivicTrace</Text>
        <Heading
          label="CIVIC REPORTING"
          title="Build a case for your neighbourhood"
          description="Document local infrastructure problems and follow the evidence as your community works toward a resolution."
        />
      </View>
      {!supabase ? (
        <Text accessibilityLiveRegion="polite" style={styles.body}>
          Connect CivicTrace to Supabase to create an account or sign in.
        </Text>
      ) : (
        <View style={local.form}>
          <Text style={styles.section}>
            {mode === 'signup' ? 'Create an account' : 'Sign in'}
          </Text>
          <Controller
            control={control}
            name="email"
            render={({ field }) => (
              <>
                <TextInput
                  accessibilityLabel="Email address"
                  placeholder="Email address"
                  style={styles.input}
                  autoCapitalize="none"
                  autoCorrect={false}
                  keyboardType="email-address"
                  autoComplete="email"
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                />
                {errors.email && (
                  <Text style={styles.error}>{errors.email.message}</Text>
                )}
              </>
            )}
          />
          <Controller
            control={control}
            name="password"
            render={({ field }) => (
              <>
                <TextInput
                  accessibilityLabel="Password"
                  placeholder="Password"
                  style={styles.input}
                  secureTextEntry
                  autoComplete={
                    mode === 'signup' ? 'new-password' : 'current-password'
                  }
                  value={field.value}
                  onBlur={field.onBlur}
                  onChangeText={field.onChange}
                />
                {errors.password && (
                  <Text style={styles.error}>{errors.password.message}</Text>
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
          <Action
            label={
              isSubmitting
                ? 'Please wait…'
                : mode === 'signup'
                  ? 'Create account'
                  : 'Sign in'
            }
            onPress={submit}
            disabled={isSubmitting}
          />
          {process.env.EXPO_PUBLIC_GOOGLE_AUTH === 'true' && (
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
          <Action
            secondary
            label={mode === 'signup' ? 'Back to sign in' : 'Create an account'}
            disabled={isSubmitting}
            onPress={() => {
              setMode(mode === 'signup' ? 'signin' : 'signup');
              setFeedback(undefined);
            }}
          />
        </View>
      )}
    </Page>
  );
}

const local = StyleSheet.create({
  intro: { gap: 28, paddingVertical: 16 },
  wordmark: { fontFamily: 'InterBold', fontSize: 24, color: color.navy },
  form: { gap: 12 },
});
