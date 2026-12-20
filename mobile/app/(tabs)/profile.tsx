import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform } from 'react-native';
import { Text, TextInput } from '../../src/features/locale';
import { useAuth } from '../../src/auth/provider';
import { supabase } from '../../src/auth/supabase';
import { Action, Heading, Page, styles } from '../../src/design/ui';

import { setPush } from '../../src/features/push';
import {
  Choices,
  Feedback,
  useLanguage,
  useTask,
} from '../../src/features/common';
export default function Profile() {
  const { session } = useAuth();
  const { lang, t } = useLanguage(),
    task = useTask();
  const [name, setName] = useState<string>(
    session?.user.user_metadata.display_name ?? '',
  );
  const [notice, setNotice] = useState('');
  const router = useRouter();
  const [password, setPassword] = useState('');
  const cache = useQueryClient();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    setError('');
    try {
      if (Platform.OS !== 'web') await setPush(false);
      await cache.cancelQueries();
      const result = await supabase?.auth.signOut({ scope: 'local' });
      if (result?.error) throw result.error;
      cache.clear();
    } catch {
      setError('Sign-out could not be completed. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Page>
      <Heading
        label="ACCOUNT"
        title={t('Profile', 'प्रोफ़ाइल')}
        description={session?.user.email}
      />
      <TextInput
        style={styles.input}
        accessibilityLabel="Display name"
        value={name}
        maxLength={80}
        placeholder="Display name"
        onChangeText={setName}
      />
      <Action
        secondary
        label={t('Save name', 'नाम सहेजें')}
        onPress={() =>
          task.run(async () => {
            const r = await supabase!.auth.updateUser({
              data: { display_name: name.trim() },
            });
            if (r.error) throw r.error;
            setNotice('Profile saved.');
          })
        }
      />
      <Action
        secondary
        label={t('My cases and contributions', 'मेरे मामले और योगदान')}
        onPress={() => router.navigate('/activity')}
      />
      <TextInput
        style={styles.input}
        accessibilityLabel="New password"
        placeholder={t('New password', 'नया पासवर्ड')}
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        autoComplete="new-password"
      />
      <Action
        secondary
        label={t('Update password', 'पासवर्ड बदलें')}
        disabled={password.length < 8 || task.busy}
        onPress={() =>
          task.run(async () => {
            const r = await supabase!.auth.updateUser({ password });
            if (r.error) throw r.error;
            setPassword('');
            setNotice('Password updated.');
          })
        }
      />
      <Text style={styles.section}>
        {t('Preferred language', 'पसंदीदा भाषा')}
      </Text>
      <Choices
        values={['English', 'हिन्दी']}
        selected={lang === 'hi' ? 'हिन्दी' : 'English'}
        onSelect={(v) =>
          task.run(async () => {
            const r = await supabase!.auth.updateUser({
              data: { language: v === 'English' ? 'en' : 'hi' },
            });
            if (r.error) throw r.error;
          })
        }
      />
      {Platform.OS !== 'web' && (
        <>
          <Action
            secondary
            label="Enable push updates"
            onPress={() =>
              task.run(async () => {
                await setPush(true);
                setNotice('Push updates enabled.');
              })
            }
          />
          <Action
            secondary
            label="Disable push updates"
            onPress={() =>
              task.run(async () => {
                await setPush(false);
                setNotice('Push updates disabled.');
              })
            }
          />
        </>
      )}
      {!!notice && <Text style={styles.body}>{notice}</Text>}
      <Feedback {...task} />
      {error && (
        <Text accessibilityLiveRegion="polite" style={styles.error}>
          {error}
        </Text>
      )}
      <Action
        secondary
        label={pending ? 'Signing out…' : 'Sign out'}
        disabled={pending}
        onPress={signOut}
      />
    </Page>
  );
}
