import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { z } from 'zod';

export default function NotificationLinks({ signedIn }: { signedIn: boolean }) {
  const router = useRouter();
  useEffect(() => {
    if (!signedIn || Platform.OS === 'web') return;
    let active = true,
      unsubscribe: (() => void) | undefined;
    void import('expo-notifications')
      .then((push) => {
        if (!active) return;
        function open(
          response: import('expo-notifications').NotificationResponse | null,
        ) {
          const id = z
            .uuid()
            .safeParse(response?.notification.request.content.data?.issue);
          if (active && id.success) {
            router.push({ pathname: '/issue/[id]', params: { id: id.data } });
            push.clearLastNotificationResponse();
          }
        }
        open(push.getLastNotificationResponse());
        const subscription = push.addNotificationResponseReceivedListener(open);
        unsubscribe = () => subscription.remove();
      })
      .catch(() => {});
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [signedIn, router]);
  return null;
}
