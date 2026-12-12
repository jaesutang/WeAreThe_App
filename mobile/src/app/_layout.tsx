import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useColorScheme } from 'react-native';

import { AnimatedSplashOverlay } from '@/components/animated-icon';
import { AuthProvider, useAuth } from '@/lib/auth';
// Registers the background location task at startup (see location-source.ts).
import '@/features/run/location-source';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { user, loading } = useAuth();

  // Keep the native splash screen up until we know whether the user is
  // signed in, so the login screen does not flash for signed-in users.
  if (loading) return null;

  return (
    <>
      <AnimatedSplashOverlay />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="running/active" options={{ gestureEnabled: false }} />
          <Stack.Screen name="running/summary" options={{ gestureEnabled: false }} />
          <Stack.Screen name="running/indoor" options={{ presentation: 'fullScreenModal' }} />
          <Stack.Screen
            name="crew/create"
            options={{ presentation: 'modal', headerShown: true, title: '크루 만들기' }}
          />
          <Stack.Screen
            name="crew/search"
            options={{ presentation: 'modal', headerShown: true, title: '크루 검색' }}
          />
          <Stack.Screen name="crew/[id]/index" />
          <Stack.Screen
            name="crew/[id]/members"
            options={{ headerShown: true, title: '멤버', headerBackTitle: '크루' }}
          />
          <Stack.Screen
            name="crew/[id]/records"
            options={{ headerShown: true, title: '크루 기록', headerBackTitle: '크루' }}
          />
          <Stack.Screen
            name="crew/[id]/settings"
            options={{ headerShown: true, title: '크루 설정', headerBackTitle: '크루' }}
          />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();
  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}
