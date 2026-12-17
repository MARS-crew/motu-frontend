import { useQuery, useQueryClient, type Query } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';
import { useEffect } from 'react';

import {
  getOpenOrders,
  getFilledOrders,
  getTradeHistories,
  getTradeHistorySummary,
} from '@/apis/tradeHistory';
import type { TradeHistoryParams } from '@/schemas/tradeHistorySchema';
import { useAuthStore } from '@/stores/useAuthStore';
import { getConnectionRetryInterval } from '@/utils/connectionError';

// 체결·취소가 보고 있는 화면에 바로 보이도록 이 간격(ms)으로 다시 불러옵니다.
const TRADE_HISTORIES_REFETCH_INTERVAL = 2_000;

// 보여 줄 내역 없이 실패했으면 오류 안내가 깜빡이지 않도록 연결 문제일 때만 천천히 다시 시도합니다.
const getRefetchInterval = (query: Pick<Query, 'state'>) =>
  query.state.error && query.state.data === undefined
    ? getConnectionRetryInterval(query)
    : TRADE_HISTORIES_REFETCH_INTERVAL;

export const TRADE_HISTORIES_QUERY_KEY = ['trade-histories'] as const;

export function useTradeHistoriesQuery(
  params: TradeHistoryParams,
  isHistoryTab: boolean,
  isCompletedTab = false,
  isPendingTab = false,
) {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const isFocused = useIsFocused();
  const queryClient = useQueryClient();
  const enabled = isLoggedIn && isFocused && isHistoryTab;
  useEffect(() => {
    if (!isLoggedIn) queryClient.removeQueries({ queryKey: TRADE_HISTORIES_QUERY_KEY });
  }, [isLoggedIn, queryClient]);
  const historyQuery = useQuery({
    queryKey: [...TRADE_HISTORIES_QUERY_KEY, 'list', params],
    queryFn: ({ signal }) => getTradeHistories(params, signal),
    enabled,
    select: (data) => (isLoggedIn ? data : undefined),
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchInterval: getRefetchInterval,
  });
  const filledOrdersQuery = useQuery({
    queryKey: [...TRADE_HISTORIES_QUERY_KEY, 'filled-orders', params],
    queryFn: ({ signal }) => getFilledOrders(params, signal),
    enabled: isLoggedIn && isFocused && isCompletedTab,
    select: (data) => (isLoggedIn ? data : undefined),
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchInterval: getRefetchInterval,
  });
  const openOrdersQuery = useQuery({
    queryKey: [...TRADE_HISTORIES_QUERY_KEY, 'open-orders', params],
    queryFn: ({ signal }) => getOpenOrders(params, signal),
    enabled: isLoggedIn && isFocused && isPendingTab,
    select: (data) => (isLoggedIn ? data : undefined),
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchInterval: getRefetchInterval,
  });
  const summaryQuery = useQuery({
    queryKey: [...TRADE_HISTORIES_QUERY_KEY, 'summary', params.from, params.to],
    queryFn: ({ signal }) => getTradeHistorySummary({ from: params.from, to: params.to }, signal),
    enabled: isLoggedIn && isFocused && (isHistoryTab || isCompletedTab),
    select: (data) => (isLoggedIn ? data : undefined),
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
    refetchInterval: getRefetchInterval,
  });
  return { historyQuery, filledOrdersQuery, openOrdersQuery, summaryQuery, isLoggedIn };
}
