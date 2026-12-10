import { useQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { getInvestmentProfile } from '@/apis/investmentProfile';
import { useAuthStore } from '@/stores/useAuthStore';
import { tokenStorage } from '@/utils/tokenStorage';

export function useInvestmentProfileQuery() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const isFocused = useIsFocused();
  return useQuery({
    queryKey: ['investment-profile', tokenStorage.getSessionId()],
    queryFn: ({ signal }) => getInvestmentProfile(signal),
    enabled: isLoggedIn && isFocused,
    select: (data) => (isLoggedIn ? data : undefined),
    retry: false,
    staleTime: 60_000,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}
