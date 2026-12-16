import { leaveListingFormFlow } from '@/utils/listingNavigation';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  ScrollView,
  View,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useDeleteListingDraftMutation } from '@/queries/useDeleteListingDraftMutation';
import { FormMessage } from '@/components/FormMessage';
import { getAuthError } from '@/utils/authError';
import { useListingAccess } from '@/hooks/useListingAccess';

import { TopBar } from '@/components/TopBar';
import { ListingApplicationCard } from '@/components/listingApplication/ListingApplicationCard';
import { ListingApplicationEmpty } from '@/components/listingApplication/ListingApplicationEmpty';
import { ListingApplicationFilters } from '@/components/listingApplication/ListingApplicationFilters';
import { LISTING_APPLICATION_FILTERS } from '@/constants/listingApplicationsPreview';
import type { ListingApplicationFilter } from '@/types/listingApplication';
import { getListingDraftRoute } from '@/utils/listingApplication';
import { useListingApplicationsQuery } from '@/queries/useListingApplicationsQuery';
import {
  sortListingDraftsBySavedAt,
  toListingApplicationServerStatus,
} from '@/utils/listingApplicationDetail';
import { useHeaderScroll } from '@/hooks/useHeaderScroll';

const LOAD_MORE_THRESHOLD = 200;

export default function MyListingApplicationsScreen() {
  const { isScrolled, handleScroll } = useHeaderScroll();
  const [filter, setFilter] = useState<ListingApplicationFilter>('all');
  const access = useListingAccess();
  const deletion = useDeleteListingDraftMutation();
  const deleteLock = useRef(false);
  const handleDelete = async (id: string) => {
    if (deleteLock.current) return;
    deleteLock.current = true;
    try {
      await deletion.mutateAsync(Number(id));
    } catch {
      /* 실패 시 카드를 유지하고 서버 메시지를 표시합니다. */
    } finally {
      deleteLock.current = false;
    }
  };
  const applicationsQuery = useListingApplicationsQuery(
    filter === 'all' ? undefined : toListingApplicationServerStatus(filter),
  );
  const items = sortListingDraftsBySavedAt(applicationsQuery.data ?? []);
  // 필터 결과가 비었을 때와 신청 내역 자체가 없을 때 안내가 다릅니다.
  const hasNoApplication = filter === 'all';
  const handleListScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    handleScroll(event);
    const { layoutMeasurement, contentOffset, contentSize } = event.nativeEvent;
    if (
      layoutMeasurement.height + contentOffset.y >= contentSize.height - LOAD_MORE_THRESHOLD &&
      applicationsQuery.hasNextPage &&
      !applicationsQuery.isFetchingNextPage
    )
      void applicationsQuery.fetchNextPage();
  };
  const filterLabel = LISTING_APPLICATION_FILTERS.find((option) => option.value === filter)?.label;
  const handleBack = () => leaveListingFormFlow('/my');
  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        leaveListingFormFlow('/my');
        return true;
      });
      return () => subscription.remove();
    }, []),
  );
  const handleContinue = async (draftId: string) => {
    const result = await access.verifyAccess();
    if (result === 'login') router.push('/(auth)/login');
    if (result === 'restricted') router.dismissTo('/listing-application');
    if (result !== 'allowed') return;
    const draft = items.find((item) => item.id === draftId);
    router.push({
      pathname: getListingDraftRoute(draft?.status === 'draft' ? draft.step : undefined),
      params: { draftId },
    });
  };
  const handleApply = () => router.dismissTo('/listing-application');
  const handleOpen = (applicationId: string) => {
    router.push({ pathname: '/listing-application/application-detail', params: { applicationId } });
  };

  return (
    <SafeAreaView className="flex-1 bg-motu-bg">
      <TopBar isScrolled={isScrolled} title="내 상장 신청" onBack={handleBack} variant="listing" />
      <ScrollView
        onScroll={handleListScroll}
        scrollEventThrottle={16}
        className="flex-1"
        contentContainerClassName="flex-grow gap-4 px-6 pb-7 pt-3"
        showsVerticalScrollIndicator={false}
      >
        {deletion.isError && (
          <FormMessage
            message={getAuthError(deletion.error)?.message}
            hasDesignMessagesOnly={false}
            size="double"
          />
        )}
        <ListingApplicationFilters value={filter} onChange={setFilter} />
        <View className="gap-2.5">
          {items.map((application) => (
            <ListingApplicationCard
              key={application.id}
              application={application}
              disabled={deletion.isPending}
              onDelete={(id) => void handleDelete(id)}
              onContinue={handleContinue}
              onOpen={handleOpen}
            />
          ))}
          {applicationsQuery.isPending && <ActivityIndicator className="py-10" />}
          {applicationsQuery.isError && (
            <FormMessage
              message={
                getAuthError(applicationsQuery.error)?.message ??
                '상장 신청 목록을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'
              }
              hasDesignMessagesOnly={false}
              size="double"
            />
          )}
          {items.length === 0 &&
            applicationsQuery.isSuccess &&
            (hasNoApplication ? (
              <ListingApplicationEmpty onApplyPress={handleApply} />
            ) : (
              <ListingApplicationEmpty filterLabel={filterLabel} />
            ))}
          {applicationsQuery.isFetchingNextPage && <ActivityIndicator className="py-4" />}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
