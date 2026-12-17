import { useQuery } from '@tanstack/react-query';

import { getPriceAlerts } from '@/apis/priceAlert';
import { QUOTE_REFETCH_INTERVAL } from '@/constants/quote';
import { useAuthStore } from '@/stores/useAuthStore';

// 이미 울린 알림도 다시 켤 수 있도록 이 상품의 알림을 모두 받습니다.
export const usePriceAlertsQuery = (stockId: number) => {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);

  return useQuery({
    queryKey: ['price-alerts', stockId],
    queryFn: () => getPriceAlerts({ stockId }),
    enabled: isLoggedIn && Number.isInteger(stockId),
    // 푸시를 받지 않는 기기에서도 알림이 울려 꺼진 상태를 보여 주도록, 켜진 알림이 있는 동안만 시세와 같은 주기로 확인합니다.
    refetchInterval: ({ state }) =>
      state.data?.some((alert) => alert.isActive) ? QUOTE_REFETCH_INTERVAL : false,
  });
};
