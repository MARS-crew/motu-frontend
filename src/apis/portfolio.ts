import { api, SessionChangedError } from '@/apis/instance';
import type { ApiResponse } from '@/types/api';
import { portfolioSchema } from '@/schemas/portfolioSchema';
import { tokenStorage } from '@/utils/tokenStorage';

// 총 자산·예수금·평가금액·평가손익·보유 종목을 현재가 기준으로 받습니다.
export const getPortfolio = async (signal?: AbortSignal) => {
  const session = tokenStorage.getSessionId();
  const { data } = await api.get<ApiResponse<unknown>>('/portfolio', { signal });
  if (session !== tokenStorage.getSessionId()) throw new SessionChangedError();
  return portfolioSchema.parse(data.data);
};
