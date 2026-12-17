import { useQuery } from '@tanstack/react-query';

import { getPriceAlerts } from '@/apis/priceAlert';
import { useAuthStore } from '@/stores/useAuthStore';

// 이미 울린 알림도 다시 켤 수 있도록 이 상품의 알림을 모두 받습니다.
export const usePriceAlertsQuery = (stockId: number) => {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);

  return useQuery({
    queryKey: ['price-alerts', stockId],
    queryFn: () => getPriceAlerts({ stockId }),
    enabled: isLoggedIn && Number.isInteger(stockId),
  });
};
