import { useInfiniteQuery } from '@tanstack/react-query';
import { useIsFocused } from 'expo-router';

import { getListingApplications } from '@/apis/listingApplication';
import type { ListingApplicationServerStatus } from '@/schemas/listingApplicationListSchema';
import { useAuthStore } from '@/stores/useAuthStore';
import { toListingApplicationListItem } from '@/utils/listingApplicationDetail';

const LISTING_APPLICATIONS_PAGE_SIZE = 20;
export const LISTING_APPLICATIONS_QUERY_KEY = ['listing-applications', 'list'] as const;

export function useListingApplicationsQuery(status?: ListingApplicationServerStatus) {
  const isFocused = useIsFocused();
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  return useInfiniteQuery({
    queryKey: [...LISTING_APPLICATIONS_QUERY_KEY, status ?? 'all'],
    queryFn: ({ pageParam, signal }) =>
      getListingApplications(
        { cursor: pageParam, size: LISTING_APPLICATIONS_PAGE_SIZE, status },
        signal,
      ),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    select: (data) =>
      isLoggedIn
        ? data.pages.flatMap((page) => page.items.map(toListingApplicationListItem))
        : undefined,
    enabled: isFocused && isLoggedIn,
    staleTime: 0,
    gcTime: 0,
    retry: false,
    refetchOnMount: 'always',
  });
}
