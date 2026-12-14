import { create } from 'zustand';

import type { TwoFactorIntent } from '@/schemas/twoFactorSessionSchema';

type LoginIntent = Extract<TwoFactorIntent, { kind: 'login' }>;
type LoginFlowState = {
  returnIntent: LoginIntent;
  completionSessionId: number | null;
  setReturnIntent: (intent: LoginIntent) => void;
  beginCompletion: (sessionId: number) => void;
  reset: () => void;
};

// 로그인 전 시도한 이동만 메모리에 보관합니다. 인증 정보는 저장하지 않습니다.
export const useLoginFlowStore = create<LoginFlowState>((set) => ({
  returnIntent: { kind: 'login' },
  completionSessionId: null,
  setReturnIntent: (returnIntent) => set({ returnIntent }),
  beginCompletion: (completionSessionId) => set({ completionSessionId }),
  reset: () => set({ returnIntent: { kind: 'login' }, completionSessionId: null }),
}));
