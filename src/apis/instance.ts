import { useLoginFlowStore } from '@/stores/useLoginFlowStore';
import { create, isAxiosError, type InternalAxiosRequestConfig } from 'axios';
import { ZodError } from 'zod';

import { API_URL, AI_API_URL } from '@/constants/env';
import { sessionTokensSchema, type SessionTokens } from '@/schemas/authSchema';
import { investmentRecommendationsRequestSchema } from '@/schemas/investmentRecommendationsSchema';
import { investmentCoachingRequestSchema } from '@/schemas/investmentCoachingSchema';
import { investmentProfileRequestSchema } from '@/schemas/investmentProfileSchema';
import { useAuthStore } from '@/stores/useAuthStore';
import type { ApiErrorResponse, ApiResponse } from '@/types/api';
import { tokenStorage } from '@/utils/tokenStorage';

type AuthRequestConfig = InternalAxiosRequestConfig & {
  hasRetriedAuth?: boolean;
  authSessionId?: number;
};

type RefreshedSession = SessionTokens & {
  sessionRevision: number;
};

const isInvestmentRecommendationsRequest = (config: InternalAxiosRequestConfig) =>
  config.baseURL === AI_API_URL && config.url === '/api/investment/recommendations';

const isInvestmentCoachingRequest = (config: InternalAxiosRequestConfig) =>
  config.baseURL === AI_API_URL && config.url === '/api/investment/coaching';

const isInvestmentProfileRequest = (config: InternalAxiosRequestConfig) =>
  config.baseURL === AI_API_URL && config.url === '/api/investment/profile';

const isTokenEndpoint = (url?: string) =>
  url === '/auth/login' ||
  url === '/auth/refresh' ||
  url?.startsWith('/auth/login/verifications') === true ||
  url === '/auth/password-reset' ||
  url === '/auth/password-reset/verify' ||
  url === '/auth/password-reset/confirm' ||
  url === '/auth/find-login-id/email-verifications' ||
  url === '/auth/find-login-id/email-verifications/confirm' ||
  url === '/users' ||
  url?.startsWith('/users/email-verifications') === true ||
  url === '/users/login-id/availability' ||
  url === '/users/nickname/availability' ||
  url === '/account-inquiries';

export const api = create({
  baseURL: API_URL,
  timeout: 10_000,
});

export class SessionChangedError extends Error {
  constructor() {
    super('Session changed while the request was pending');
    this.name = 'SessionChangedError';
  }
}

export async function clearAuthSession() {
  useLoginFlowStore.getState().reset();
  useAuthStore.getState().setLoggedIn(false);
  await tokenStorage.clear();
}

let refreshing: {
  sessionId: number;
  promise: Promise<RefreshedSession>;
} | null = null;

// 같은 세션의 동시 요청은 하나의 토큰 재발급 요청을 공유합니다.
export function refreshSession(): Promise<RefreshedSession> {
  const sessionId = tokenStorage.getSessionId();

  if (refreshing?.sessionId === sessionId) {
    return refreshing.promise;
  }

  const promise = (async () => {
    const revision = tokenStorage.getRevision();
    const refreshToken = await tokenStorage.getRefreshToken();

    if (revision !== tokenStorage.getRevision()) {
      throw new SessionChangedError();
    }

    if (!refreshToken) {
      await clearAuthSession();
      throw new SessionChangedError();
    }

    let persistenceRevision: number | null = null;

    try {
      const { data } = await api.post<ApiResponse<unknown>>('/auth/refresh', {
        refreshToken,
      });

      const tokens = sessionTokensSchema.parse(data.data);

      if (revision !== tokenStorage.getRevision()) {
        throw new SessionChangedError();
      }

      const persistence = tokenStorage.rotateTokens(tokens.accessToken, tokens.refreshToken);
      const sessionRevision = tokenStorage.getRevision();

      persistenceRevision = sessionRevision;
      await persistence;

      if (sessionRevision !== tokenStorage.getRevision()) {
        throw new SessionChangedError();
      }

      return { ...tokens, sessionRevision };
    } catch (error) {
      // 통신 장애는 토큰을 폐기하지 않습니다.
      if (
        sessionId === tokenStorage.getSessionId() &&
        (revision === tokenStorage.getRevision() ||
          persistenceRevision === tokenStorage.getRevision()) &&
        ((isAxiosError(error) &&
          (error.response?.status === 401 || error.response?.status === 403)) ||
          error instanceof ZodError ||
          persistenceRevision !== null)
      ) {
        await clearAuthSession();
      }

      throw error;
    }
  })().finally(() => {
    if (refreshing?.promise === promise) {
      refreshing = null;
    }
  });

  refreshing = { sessionId, promise };

  return promise;
}

api.interceptors.request.use(async (config) => {
  if (isTokenEndpoint(config.url)) {
    config.headers.delete('Authorization');
    return config;
  }

  const request = config as AuthRequestConfig;
  request.authSessionId ??= tokenStorage.getSessionId();

  const accessToken = await tokenStorage.getAccessToken();

  if (request.authSessionId !== tokenStorage.getSessionId()) {
    throw new SessionChangedError();
  }

  if (isInvestmentRecommendationsRequest(config)) {
    if (!accessToken) throw new SessionChangedError();
    config.data = investmentRecommendationsRequestSchema.parse({ access_token: accessToken });
  } else if (isInvestmentCoachingRequest(config)) {
    if (!accessToken) {
      throw new SessionChangedError();
    }

    // 재요청에도 최신 토큰을 본문에 설정합니다.
    config.data = investmentCoachingRequestSchema.parse({
      access_token: accessToken,
    });
  } else if (isInvestmentProfileRequest(config)) {
    if (!accessToken) {
      throw new SessionChangedError();
    }

    // 날짜 조건은 유지하고 이전 본문 토큰만 교체합니다.
    const body: unknown = typeof config.data === 'string' ? JSON.parse(config.data) : config.data;

    const period = investmentProfileRequestSchema.omit({ access_token: true }).parse(body ?? {});

    config.data = investmentProfileRequestSchema.parse({
      ...period,
      access_token: accessToken,
    });
  }

  if (accessToken) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
  }

  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!isAxiosError<ApiErrorResponse>(error) || error.response?.status !== 401 || !error.config) {
      return Promise.reject(error);
    }

    const config = error.config as AuthRequestConfig;

    // 로그인 등의 인증 실패는 자동 재시도하지 않습니다.
    if (isTokenEndpoint(config.url)) {
      return Promise.reject(error);
    }

    if (config.authSessionId !== tokenStorage.getSessionId()) {
      throw new SessionChangedError();
    }

    const errorCode: unknown = error.response.data?.error?.code;
    const rejectedToken = config.headers.get('Authorization');
    const currentToken = await tokenStorage.getAccessToken();

    if (config.authSessionId !== tokenStorage.getSessionId()) {
      throw new SessionChangedError();
    }

    // 다른 요청이 이미 토큰을 갱신했다면 최신 토큰으로 재시도합니다.
    if (currentToken && rejectedToken !== `Bearer ${currentToken}`) {
      if (config.hasRetriedAuth) {
        return Promise.reject(error);
      }

      config.hasRetriedAuth = true;
      return api.request(config);
    }

    if (
      isInvestmentRecommendationsRequest(config) ||
      isInvestmentCoachingRequest(config) ||
      isInvestmentProfileRequest(config)
    ) {
      // AI 서버의 인증 거절만으로 앱 세션을 폐기하지 않습니다.
      if (config.hasRetriedAuth) {
        return Promise.reject(error);
      }

      config.hasRetriedAuth = true;

      const session = await refreshSession();

      if (session.sessionRevision !== tokenStorage.getRevision()) {
        throw new SessionChangedError();
      }

      return api.request(config);
    }

    if (config.hasRetriedAuth || errorCode !== 'AUTH_TOKEN_EXPIRED') {
      await clearAuthSession();
      return Promise.reject(error);
    }

    config.hasRetriedAuth = true;

    const session = await refreshSession();

    if (session.sessionRevision !== tokenStorage.getRevision()) {
      throw new SessionChangedError();
    }

    config.headers.set('Authorization', `Bearer ${session.accessToken}`);

    return api.request(config);
  },
);
