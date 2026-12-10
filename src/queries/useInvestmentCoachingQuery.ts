import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { getInvestmentCoaching } from '@/apis/investmentCoaching';
import { useAuthStore } from '@/stores/useAuthStore';
import { tokenStorage } from '@/utils/tokenStorage';

export function useInvestmentCoachingQuery() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const isFocused = useIsFocused();
  return useQuery({
    queryKey: ['investment-coaching', tokenStorage.getSessionId()],
    queryFn: ({ signal }) => getInvestmentCoaching(signal),
    enabled: isLoggedIn && isFocused,
    select: (data) => (isLoggedIn ? data : undefined),
    retry: false,
    staleTime: 60_000,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
