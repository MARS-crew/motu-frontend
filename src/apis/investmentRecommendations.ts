import { isAxiosError } from 'axios';
import { z } from 'zod';

import { api, SessionChangedError } from '@/apis/instance';
import { AI_API_URL } from '@/constants/env';
import { investmentRecommendationsSchema } from '@/schemas/investmentRecommendationsSchema';
import { tokenStorage } from '@/utils/tokenStorage';

const NO_RECOMMENDATION_CONTEXT =
  '상품 추천에 필요한 보유 상품 또는 관심 상품이 없습니다. 둘 중 하나를 추가한 뒤 다시 요청해 주세요.';
const recommendationsErrorSchema = z.object({ detail: z.string() });

export function getInvestmentRecommendationsError(error: unknown) {
  if (!isAxiosError(error)) return null;
  const result = recommendationsErrorSchema.safeParse(error.response?.data);
  return result.success ? result.data.detail : null;
}

export async function getInvestmentRecommendations(signal?: AbortSignal) {
  const session = tokenStorage.getSessionId();
  try {
    const { data } = await api.post<unknown>(
      '/api/investment/recommendations',
      {},
      {
        baseURL: AI_API_URL,
        signal,
        timeout: 60_000,
      },
    );
    if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
    return { status: 'ready' as const, ...investmentRecommendationsSchema.parse(data) };
  } catch (error) {
    if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
    const message = getInvestmentRecommendationsError(error);
    if (
      isAxiosError(error) &&
      error.response?.status === 422 &&
      message === NO_RECOMMENDATION_CONTEXT
    )
      return { status: 'empty' as const, message };
    throw error;
  }
}
