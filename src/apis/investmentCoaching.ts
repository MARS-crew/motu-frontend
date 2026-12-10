import { isAxiosError } from 'axios';
import { z } from 'zod';

import { api, SessionChangedError } from '@/apis/instance';
import { AI_API_URL } from '@/constants/env';
import { investmentCoachingSchema } from '@/schemas/investmentCoachingSchema';
import { tokenStorage } from '@/utils/tokenStorage';

const NO_HOLDINGS_MESSAGE =
  'AI 코칭에 필요한 보유 상품이 없습니다. 상품을 보유한 뒤 다시 요청해 주세요.';
const coachingErrorSchema = z.object({ detail: z.string() });

export function getInvestmentCoachingError(error: unknown) {
  if (!isAxiosError(error)) return null;
  const result = coachingErrorSchema.safeParse(error.response?.data);
  return result.success ? result.data.detail : null;
}

export async function getInvestmentCoaching(signal?: AbortSignal) {
  const session = tokenStorage.getSessionId();
  try {
    const { data } = await api.post<unknown>(
      '/api/investment/coaching',
      {},
      {
        baseURL: AI_API_URL,
        signal,
        timeout: 60_000,
      },
    );
    if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
    return { status: 'ready' as const, coaching: investmentCoachingSchema.parse(data) };
  } catch (error) {
    if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
    const message = getInvestmentCoachingError(error);
    if (isAxiosError(error) && error.response?.status === 422 && message === NO_HOLDINGS_MESSAGE)
      return { status: 'empty' as const, message };
    throw error;
  }
}
