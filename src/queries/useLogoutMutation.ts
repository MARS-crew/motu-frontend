import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';

import { postLogout } from '@/apis/auth';
import { clearAuthSession, SessionChangedError } from '@/apis/instance';
import { useSignupFormStore } from '@/stores/useSignupFormStore';
import { pendingLoginStorage } from '@/utils/pendingLoginStorage';
import { unregisterPushInstallation } from '@/utils/pushRegistration';
import { tokenStorage } from '@/utils/tokenStorage';

// 현재 기기의 푸시를 해제한 뒤 서버 로그아웃을 요청하고, 결과와 관계없이 이 기기의 세션을 지웁니다.
export function useLogoutMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    retry: false,
    mutationFn: async () => {
      const sessionId = tokenStorage.getSessionId();
      await unregisterPushInstallation();
      if (sessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();
      const refreshToken = await tokenStorage.getRefreshToken();
      if (sessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();
      if (refreshToken) await postLogout(refreshToken).catch(() => undefined);
      if (sessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();

      const clearing = clearAuthSession();
      const clearedSessionId = tokenStorage.getSessionId();
      useSignupFormStore.getState().reset();
      await Promise.allSettled([
        clearing,
        pendingLoginStorage.clear(),
        queryClient.cancelQueries(),
      ]);
      if (clearedSessionId !== tokenStorage.getSessionId()) throw new SessionChangedError();
      queryClient.clear();
      router.replace('/(auth)/login');
    },
  });
}
