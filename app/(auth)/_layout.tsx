import { Redirect, Stack, useSegments, useIsFocused } from 'expo-router';

import { useLoginFlowStore } from '@/stores/useLoginFlowStore';
import { useAuthStore } from '@/stores/useAuthStore';

export default function AuthLayout() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const isCompletingLogin = useLoginFlowStore((state) => state.completionSessionId !== null);
  const segments = useSegments();
  const isFocused = useIsFocused();
  const isPublicAuthFlow = ['new-password', 'account-inquiry'].includes(
    segments[segments.length - 1],
  );

  // 메일의 일회용 링크는 기존 로그인 세션이 있어도 검증·사용할 수 있어야 합니다.
  if (isLoggedIn && !isCompletingLogin && !isPublicAuthFlow && isFocused)
    return <Redirect href="/(tabs)" />;

  return <Stack screenOptions={{ headerShown: false }} />;
}
