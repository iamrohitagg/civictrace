import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular';
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold';
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold';
import { useFonts } from 'expo-font';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator } from 'react-native';
import { AuthProvider, useAuth } from '../src/auth/provider';
import { ApiError } from '../src/api/client';
import { color } from '../src/design/ui';
import NotificationLinks from '../src/features/NotificationLinks';
import { useState } from 'react';

function Routes() {
  const { ready, session } = useAuth();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: (failures, error) =>
              failures < 1 &&
              !(
                error instanceof ApiError &&
                error.status &&
                error.status < 500
              ),
          },
        },
      }),
  );
  const [loaded, fontError] = useFonts({
    InterRegular: Inter_400Regular,
    InterSemibold: Inter_600SemiBold,
    InterBold: Inter_700Bold,
  });
  if (!ready || (!loaded && !fontError)) {
    return (
      <ActivityIndicator
        accessibilityLabel="Loading CivicTrace"
        color={color.teal}
        style={{ flex: 1 }}
      />
    );
  }
  return (
    <QueryClientProvider client={queryClient}>
      <StatusBar style="dark" />
      <NotificationLinks signedIn={!!session} />
      <Stack
        screenOptions={{ contentStyle: { backgroundColor: color.background } }}
      >
        <Stack.Protected guard={!session}>
          <Stack.Screen name="sign-in" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!!session}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="case/[id]/complaints"
            options={{ title: 'Complaints' }}
          />
          <Stack.Screen
            name="case/[id]/resolution"
            options={{ title: 'Resolution review' }}
          />
          <Stack.Screen
            name="case/[id]/evidence"
            options={{ title: 'Add evidence' }}
          />
          <Stack.Screen
            name="issue/[id]"
            options={{ title: 'Issue details' }}
          />
        </Stack.Protected>
      </Stack>
    </QueryClientProvider>
  );
}

export default function Layout() {
  return (
    <AuthProvider>
      <Routes />
    </AuthProvider>
  );
}
