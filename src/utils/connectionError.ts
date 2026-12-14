import type { Query } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { CONNECTION_RETRY_INTERVAL } from '@/constants/connection';

// 서버 응답을 받지 못한 실패(연결 끊김·시간 초과)입니다. 4xx·5xx는 서버가 응답한 것이라 제외합니다.
export const isConnectionError = (error: unknown) => isAxiosError(error) && !error.response;

// Query의 refetchInterval에 넣으면 연결 문제로 실패했을 때만 다시 시도하고, 성공하면 멈춥니다.
// 네트워크 상태 모듈은 네이티브 빌드가 필요해, 실패한 요청을 다시 보내는 방식으로 복구를 확인합니다.
export const getConnectionRetryInterval = (query: Pick<Query, 'state'>) =>
  isConnectionError(query.state.error) ? CONNECTION_RETRY_INTERVAL : false;
