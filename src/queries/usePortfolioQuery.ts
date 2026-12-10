import { useIsFocused } from 'expo-router';
import { tokenStorage } from '@/utils/tokenStorage';
import { useQuery } from '@tanstack/react-query';

import { getPortfolio } from '@/apis/portfolio';
import { useAuthStore } from '@/stores/useAuthStore';
import { toPortfolio } from '@/utils/portfolio';

// 포트폴리오는 회원만 조회할 수 있습니다.
export const usePortfolioQuery = () => {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);

  const isFocused = useIsFocused();
  return useQuery({
    queryKey: ['portfolio', tokenStorage.getSessionId()],
    queryFn: ({ signal }) => getPortfolio(signal),
    select: (data) => (isLoggedIn ? toPortfolio(data) : undefined),
    enabled: isLoggedIn && isFocused,
    retry: false,
    staleTime: 0,
    gcTime: 0,
    refetchOnMount: 'always',
  });
};
