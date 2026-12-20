import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';
import { z } from 'zod';
import { request } from '../api/issues';
export async function setPush(enabled: boolean) {
  if (Platform.OS === 'web')
    throw new Error('Push notifications are available on mobile devices.');
  const push = await import('expo-notifications');
  let token = await SecureStore.getItemAsync('civic.push');
  if (enabled) {
    if (Platform.OS === 'android')
      await push.setNotificationChannelAsync('cases', {
        name: 'Case updates',
        importance: push.AndroidImportance.DEFAULT,
      });
    if (!(await push.requestPermissionsAsync()).granted)
      throw new Error('Enable notifications in device settings.');
    const projectId =
      process.env.EXPO_PUBLIC_EAS_PROJECT_ID || Constants.easConfig?.projectId;
    if (!projectId)
      throw new Error('Configure the EAS project ID for push delivery.');
    token = (await push.getExpoPushTokenAsync({ projectId })).data;
  }
  if (!token) return;
  await request('/api/devices/register', z.object({ ok: z.boolean() }), {
    body: { token, enabled },
  });
  if (enabled) await SecureStore.setItemAsync('civic.push', token);
  else await SecureStore.deleteItemAsync('civic.push');
}
