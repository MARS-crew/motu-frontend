import { isAxiosError } from 'axios';
import { z } from 'zod';

import { api, SessionChangedError } from '@/apis/instance';
import { AI_API_URL } from '@/constants/env';
import { investmentProfileSchema } from '@/schemas/investmentProfileSchema';
import { tokenStorage } from '@/utils/tokenStorage';

const INSUFFICIENT_TRADES_MESSAGE =
  'AI가 분석할 투자 내역이 부족해요.\n더 많은 투자 활동을 통해 AI 분석 결과를 받아보세요.';
const aiErrorSchema = z.object({ detail: z.string() });

export function getInvestmentProfileError(error: unknown) {
  if (!isAxiosError(error)) return null;
  const parsed = aiErrorSchema.safeParse(error.response?.data);
  return parsed.success ? parsed.data.detail : null;
}

export async function getInvestmentProfile(signal?: AbortSignal) {
  const session = tokenStorage.getSessionId();
  try {
    // 공용 인터셉터가 SecureStore의 최신 토큰을 요청 본문에 넣습니다.
    const { data } = await api.post<unknown>(
      '/api/investment/profile',
      {},
      {
        baseURL: AI_API_URL,
        signal,
        timeout: 60_000,
      },
    );
    if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
    return { status: 'ready' as const, profile: investmentProfileSchema.parse(data) };
  } catch (error) {
    if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
    if (
      isAxiosError(error) &&
      error.response?.status === 422 &&
      getInvestmentProfileError(error) === INSUFFICIENT_TRADES_MESSAGE
    )
      return { status: 'insufficient' as const };
    throw error;
  }
}
