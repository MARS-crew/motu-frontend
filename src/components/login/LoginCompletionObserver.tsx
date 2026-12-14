import { router } from 'expo-router';
import { useCallback, useEffect } from 'react';

import { SecuritySetupModal } from '@/components/login/SecuritySetupModal';
import { useLoginCompletionQuery } from '@/queries/useLoginCompletionQuery';
import { useAuthStore } from '@/stores/useAuthStore';
import { useLoginFlowStore } from '@/stores/useLoginFlowStore';
import { tokenStorage } from '@/utils/tokenStorage';
import { getTwoFactorReturnRoute } from '@/utils/twoFactorSession';

// 일반 로그인과 새 기기 이메일·SMS 인증 모두 같은 완료 흐름을 사용합니다.
export function LoginCompletionObserver() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const sessionId = useLoginFlowStore((state) => state.completionSessionId);
  const intent = useLoginFlowStore((state) => state.returnIntent);
  const isCurrentSession =
    isLoggedIn && sessionId !== null && sessionId === tokenStorage.getSessionId();
  const status = useLoginCompletionQuery(isCurrentSession);
  const finish = useCallback(
    (isSetup = false) => {
      if (!isLoggedIn || sessionId === null || sessionId !== tokenStorage.getSessionId()) return;
      router.dismissTo(
        isSetup
          ? { pathname: '/two-factor-verify', params: { intent: JSON.stringify(intent) } }
          : getTwoFactorReturnRoute(intent),
      );
      useLoginFlowStore.getState().reset();
    },
    [intent, isLoggedIn, sessionId],
  );
  useEffect(() => {
    if (!isCurrentSession || status.isFetching) return;
    // 상태 조회 실패를 미설정으로 간주하지 않고 로그인한 화면으로 돌아갑니다.
    if (status.isError || (status.isSuccess && status.data.status === 'ENABLED')) finish();
  }, [isCurrentSession, status.isFetching, status.isError, status.isSuccess, status.data, finish]);

  return (
    <SecuritySetupModal
      isVisible={
        isCurrentSession &&
        !status.isFetching &&
        status.isSuccess &&
        status.data.status !== 'ENABLED'
      }
      onClose={() => finish()}
      onSetupPress={() => finish(true)}
    />
  );
}
