import { useInfiniteQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { getStocks } from '@/apis/stock';
import type { MarketSort } from '@/types/product';
import { getConnectionRetryInterval } from '@/utils/connectionError';
import { toProduct } from '@/utils/stock';

const STOCKS_PAGE_SIZE = 20;
// 목록을 보고 있는 동안 시세를 새로 받는 간격(ms)입니다. 연결이 끊긴 것도 이때 알 수 있습니다.
const STOCKS_REFETCH_INTERVAL = 30_000;

type UseStocksQueryParams = {
  sectorCode: number | null;
  sort: MarketSort;
};

// 마켓 상품 목록입니다. 비회원도 조회할 수 있고, 회원이면 관심 여부가 채워집니다.
export const useStocksQuery = ({ sectorCode, sort }: UseStocksQueryParams) => {
  // 탭 화면은 다른 탭에 있어도 마운트되어 있어, 보고 있을 때만 주기적으로 조회합니다.
  const isFocused = useIsFocused();

  return useInfiniteQuery({
    queryKey: ['stocks', 'list', sectorCode, sort],
    queryFn: ({ pageParam }) =>
      getStocks({
        cursor: pageParam,
        size: STOCKS_PAGE_SIZE,
        sectorCode: sectorCode ?? undefined,
        sort,
      }),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    select: (data) => data.pages.flatMap((page) => page.items.map(toProduct)),
    refetchInterval: (query) =>
      isFocused && (getConnectionRetryInterval(query) || STOCKS_REFETCH_INTERVAL),
  });
};
