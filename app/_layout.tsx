import '../global.css';

import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { LoginCompletionObserver } from '@/components/login/LoginCompletionObserver';
import { useAuthStore } from '@/stores/useAuthStore';
import { PushNotificationObserver } from '@/components/PushNotificationObserver';
import { queryClient } from '@/queries/queryClient';
import { useAppFonts } from '@/hooks/useAppFonts';
import { useRestoreSession } from '@/hooks/useRestoreSession';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const { isLoaded, error } = useAppFonts();
  const isSessionReady = useRestoreSession();

  useEffect(() => {
    if (error) console.warn('Pretendard 폰트를 불러오지 못했습니다.', error);
    if ((isLoaded || error) && isSessionReady) SplashScreen.hide();
  }, [isLoaded, error, isSessionReady]);

  if ((!isLoaded && !error) || !isSessionReady) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <SafeAreaProvider>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={isLoggedIn}>
            <Stack.Screen name="profile-edit" />
            <Stack.Screen name="notification-settings" />
            <Stack.Screen name="notification" />
            <Stack.Screen name="two-factor-security" />
            <Stack.Screen name="two-factor-required" />
            <Stack.Screen name="two-factor-verify" />
          </Stack.Protected>
        </Stack>
        <LoginCompletionObserver />
        <PushNotificationObserver />
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </QueryClientProvider>
  );
}
