import * as Browser from 'expo-web-browser';
import { Platform } from 'react-native';
import { supabase } from './supabase';
export async function googleSignIn() {
  if (!supabase) throw new Error('Configure Supabase first.');
  const web = Platform.OS === 'web';
  const redirectTo = web ? window.location.origin : 'civictrace://auth-return';
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: !web },
  });
  if (error) throw error;
  if (web) return;
  const response = await Browser.openAuthSessionAsync(data.url, redirectTo);
  if (response.type !== 'success') return;
  const code = new URL(response.url).searchParams.get('code');
  if (!code)
    throw new Error('Google sign-in did not return a confirmation code.');
  const result = await supabase.auth.exchangeCodeForSession(code);
  if (result.error) throw result.error;
}
