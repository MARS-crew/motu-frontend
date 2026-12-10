import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { getInvestmentRecommendations } from '@/apis/investmentRecommendations';
import { useAuthStore } from '@/stores/useAuthStore';
import { tokenStorage } from '@/utils/tokenStorage';

export function useInvestmentRecommendationsQuery() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const isFocused = useIsFocused();
  return useQuery({
    queryKey: ['investment-recommendations', tokenStorage.getSessionId()],
    queryFn: ({ signal }) => getInvestmentRecommendations(signal),
    enabled: isLoggedIn && isFocused,
    select: (data) => (isLoggedIn ? data : undefined),
    retry: false,
    staleTime: 60_000,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
