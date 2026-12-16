import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import { router, useIsFocused } from 'expo-router';
import { cssInterop } from 'nativewind';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { LoginHeader } from '@/components/login/LoginHeader';
import { ScreenBottomTabBar } from '@/components/BottomTabBar';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button } from '@/components/Button';
import { ListingRestrictionModal } from '@/components/listingApplication/ListingRestrictionModal';
import { useListingDraftsQuery } from '@/queries/useListingDraftsQuery';
import { toListingDraftSummaryItem } from '@/utils/listingDraft';
import { getListingDraftRoute } from '@/utils/listingApplication';
import { useTwoFactorGate } from '@/hooks/useTwoFactorGate';
import { useListingAccess } from '@/hooks/useListingAccess';
import { ListingCriteriaModal } from '@/components/listingApplication/ListingCriteriaModal';
import { LISTING_APPLICATION_STEPS } from '@/constants/listingApplicationPreview';
import {
  listingApplicationEntrySchema,
  type ListingApplicationEntryForm,
} from '@/schemas/listingApplicationSchema';

cssInterop(Image, { className: 'style' });

export default function ListingApplicationEntryScreen() {
  const access = useListingAccess();
  const security = useTwoFactorGate();
  const isFocused = useIsFocused();
  const draftsQuery = useListingDraftsQuery(2);
  const summary = draftsQuery.isSuccess ? draftsQuery.data : undefined;
  const draftItems = summary?.items.map(toListingDraftSummaryItem) ?? [];
  const canCreate = Boolean(summary?.canCreate) && !draftsQuery.isFetching;
  // 임시저장은 계정당 최대 개수까지만 만들 수 있습니다(마지막 저장 후 90일이 지나면 만료).
  const hasReachedDraftLimit = Boolean(summary && summary.totalCount >= summary.maxCount);
  const [dismissedRestrictionKey, setDismissedRestrictionKey] = useState<string | null>(null);
  const isRestrictionVisible =
    isFocused && Boolean(access.restriction) && dismissedRestrictionKey !== access.restrictionKey;
  const [isCriteriaVisible, setIsCriteriaVisible] = useState(false);
  const [hasCriteriaInteracted, setHasCriteriaInteracted] = useState(false);
  const { control, handleSubmit, setValue } = useForm<ListingApplicationEntryForm>({
    resolver: zodResolver(listingApplicationEntrySchema),
    defaultValues: { hasConfirmedCriteria: false },
    reValidateMode: 'onChange',
  });
  const hasConfirmedCriteria = useWatch({ control, name: 'hasConfirmedCriteria' });
  const handleBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/my'));
  const handleOpenCriteria = () => setIsCriteriaVisible(true);
  const handleCloseCriteria = () => setIsCriteriaVisible(false);
  const handleStart = () => {
    if (!canCreate) return;
    void handleSubmit(async () => {
      const result = await access.verifyAccess();
      if (result === 'restricted') setDismissedRestrictionKey(null);
      if (result === 'login')
        router.push({ pathname: '/login', params: { returnTo: '/listing-application' } });
      if (result === 'allowed') {
        try {
          if (
            await security.requireVerification({
              kind: 'listing',
              pathname: '/listing-application/basic-info',
              origin: '/listing-application',
            })
          )
            router.push('/listing-application/basic-info');
        } catch {
          /* 상태 조회 실패 시 진입하지 않습니다. */
        }
      }
    })();
  };
  const handleCloseRestriction = () => setDismissedRestrictionKey(access.restrictionKey);
  const handleRestrictionDetails = () => {
    setDismissedRestrictionKey(access.restrictionKey);
    router.push('/listing-application/restriction');
  };
  const handleRestrictionInquiry = () => {
    setDismissedRestrictionKey(access.restrictionKey);
    router.push({
      pathname: '/account-inquiry',
      params: {
        type: access.restriction?.label === '계정 잠금' ? 'LOGIN_FAILED_LOCKED' : 'SUSPENDED',
      },
    });
  };
  const handleViewAll = () => router.push('/listing-application/my-applications');
  const handleContinue = async (draftId: string) => {
    const result = await access.verifyAccess();
    if (result === 'restricted') setDismissedRestrictionKey(null);
    if (result === 'login')
      router.push({ pathname: '/login', params: { returnTo: '/listing-application' } });
    if (result !== 'allowed') return;
    const pathname = getListingDraftRoute(
      summary?.items.find((draft) => String(draft.id) === draftId)?.currentStep,
    );
    try {
      if (
        !(await security.requireVerification({
          kind: 'listing',
          pathname,
          draftId,
          origin: '/listing-application',
        }))
      )
        return;
    } catch {
      return;
    }
    router.push({
      pathname: getListingDraftRoute(
        summary?.items.find((draft) => String(draft.id) === draftId)?.currentStep,
      ),
      params: { draftId },
    });
  };

  const handleCriteriaChange = (isConfirmed: boolean) => {
    setHasCriteriaInteracted(true);
    setValue('hasConfirmedCriteria', isConfirmed, { shouldDirty: true, shouldValidate: true });
  };
  const handleConfirmCriteria = () => {
    handleCriteriaChange(true);
    setIsCriteriaVisible(false);
  };
  const handleNewApplication = () => {
    setHasCriteriaInteracted(true);
    handleStart();
  };
  const hasCriteriaError = hasCriteriaInteracted && !hasConfirmedCriteria;
  const isStartDisabled =
    !hasConfirmedCriteria || !canCreate || access.isChecking || security.isChecking;
  return (
    <SafeAreaView edges={['top']} className="flex-1 bg-motu-bg">
      <LoginHeader title="상장 신청" onBack={handleBack} />
      <ScrollView
        className="flex-1"
        contentContainerClassName="grow gap-[14px] px-[24px] pb-[28px] pt-[12px]"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-[6px]">
          <Text
            accessibilityRole="header"
            className="font-pretendard-bold text-[24px] leading-[32px] text-motu-text-primary text-no-font-padding"
          >
            신청 전에 확인해 주세요.
          </Text>
          <Text className="font-pretendard-medium text-[13px] leading-[18px] text-motu-text-secondary text-no-font-padding">
            아래 순서대로 신청서를 작성합니다.
          </Text>
        </View>
        <View className="gap-[4px]">
          {LISTING_APPLICATION_STEPS.map((step) => (
            <View
              key={step}
              className="flex-row items-center gap-[12px] rounded-[12px] border border-motu-border bg-motu-surface-card px-[16px] py-[11px]"
            >
              <Text className="flex-1 font-pretendard-medium text-[14px] leading-[20px] text-motu-text-primary text-no-font-padding">
                {step}
              </Text>
              <Text className="font-pretendard-medium text-[11px] leading-[14px] text-motu-text-tertiary text-no-font-padding">
                입력 예정
              </Text>
            </View>
          ))}
        </View>
        <View
          className={`gap-[12px] rounded-[12px] border bg-motu-surface-card px-[16px] py-[14px] ${hasCriteriaError ? 'border-motu-red' : 'border-motu-border'}`}
        >
          <Pressable
            accessibilityRole="button"
            onPress={handleOpenCriteria}
            hitSlop={8}
            className="flex-row items-center gap-[2px] self-start"
          >
            <Text className="font-pretendard-medium text-[13px] leading-[18px] text-motu-text-secondary text-no-font-padding">
              상장 기준 보기
            </Text>
            <Image
              source={require('../../assets/icons/listingApplication/form/chevronRight.svg')}
              className="h-[16px] w-[16px]"
              contentFit="contain"
              accessible={false}
            />
          </Pressable>
          <Controller
            control={control}
            name="hasConfirmedCriteria"
            render={({ field: { value } }) => (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityLabel="상장 기준을 확인했습니다."
                accessibilityState={{ checked: value }}
                onPress={() => handleCriteriaChange(!value)}
                className="flex-row items-center gap-[12px]"
              >
                <View
                  className={`h-[22px] w-[22px] items-center justify-center rounded-[6px] ${value ? 'bg-motu-black' : 'border-[1.5px] border-motu-grey-light bg-white'}`}
                >
                  {value && (
                    <Image
                      source={require('../../assets/icons/listingApplication/entry/check.svg')}
                      className="h-[14px] w-[14px]"
                      contentFit="contain"
                    />
                  )}
                </View>
                <Text className="flex-1 font-pretendard-medium text-[14px] leading-[20px] text-motu-text-primary text-no-font-padding">
                  상장 기준을 확인했습니다.
                </Text>
              </Pressable>
            )}
          />
          {hasCriteriaError && (
            <Text
              accessibilityLiveRegion="polite"
              className="font-pretendard-medium text-[11px] leading-[14px] text-motu-red text-no-font-padding"
            >
              상장 기준을 확인해 주세요.
            </Text>
          )}
        </View>
        <Button title="신청 시작" disabled={isStartDisabled} onPress={handleStart} />
        {hasReachedDraftLimit && (
          <Text
            accessibilityLiveRegion="polite"
            className="font-pretendard-medium text-[11px] leading-[14px] text-motu-red text-no-font-padding"
          >
            {`임시 저장은 최대 ${summary?.maxCount}개까지 가능해요. 작성 중인 신청서를 이어서 작성하거나 삭제해 주세요.`}
          </Text>
        )}
        <View className="min-h-0 flex-1" />
        {summary && (
          <View className="gap-[10px] rounded-[14px] bg-motu-bg-secondary px-[16px] py-[14px]">
            <View className="flex-row items-center gap-[6px]">
              <Text className="font-pretendard-medium text-[12px] leading-[16px] text-motu-grey text-no-font-padding">
                작성 중인 신청서
              </Text>
              <Text className="font-pretendard-medium text-[12px] leading-[16px] text-motu-grey-light text-no-font-padding">
                {`${summary.totalCount}/${summary.maxCount}`}
              </Text>
            </View>
            {draftItems.length > 0 && (
              <View className="rounded-[12px] bg-white px-[14px]">
                {draftItems.map((draft, index) => (
                  <Pressable
                    key={draft.id}
                    accessibilityRole="button"
                    accessibilityLabel={`${draft.name} 이어서 작성`}
                    disabled={security.isChecking}
                    onPress={() => void handleContinue(draft.id)}
                    className={`flex-row items-center gap-[8px] py-[10px] active:opacity-60 ${index > 0 ? 'border-t border-motu-grey-lighter' : ''}`}
                  >
                    <View className="min-w-0 flex-1 gap-[4px]">
                      <Text
                        numberOfLines={1}
                        className="font-pretendard-bold text-[15px] leading-[20px] text-motu-black text-no-font-padding"
                      >
                        {draft.name}
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="font-pretendard-medium text-[11px] leading-[14px] text-motu-grey text-no-font-padding"
                      >
                        {`임시 저장 · ${draft.step} ${draft.progress} · ${draft.savedAt}`}
                      </Text>
                    </View>
                    <View className="flex-row items-center gap-[2px]">
                      <Text className="font-pretendard-medium text-[12px] leading-[16px] text-motu-grey text-no-font-padding">
                        이어서 작성
                      </Text>
                      <Image
                        source={require('../../assets/icons/listingApplication/form/chevronRight.svg')}
                        className="h-[16px] w-[16px]"
                        contentFit="contain"
                        accessible={false}
                      />
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
            <View className="flex-row gap-[8px]">
              <View className="w-[144px]">
                <Button title="전체 보기" variant="secondary" size="md" onPress={handleViewAll} />
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ disabled: !canCreate }}
                disabled={!canCreate || access.isChecking || security.isChecking}
                onPress={handleNewApplication}
                className="h-11 flex-1 items-center justify-center rounded-xl bg-motu-grey-lighter active:opacity-60"
              >
                <Text
                  className={`font-pretendard-bold text-[15px] leading-5 ${canCreate ? 'text-motu-black' : 'text-motu-disabled'}`}
                >
                  새 신청서 작성
                </Text>
              </Pressable>
            </View>
          </View>
        )}
      </ScrollView>
      <ScreenBottomTabBar />
      <ListingCriteriaModal
        isVisible={isCriteriaVisible}
        onClose={handleCloseCriteria}
        onConfirm={handleConfirmCriteria}
      />
      <ListingRestrictionModal
        isVisible={isRestrictionVisible}
        label={access.restriction?.label}
        onClose={handleCloseRestriction}
        onDetailsPress={handleRestrictionDetails}
        onInquiryPress={handleRestrictionInquiry}
      />
    </SafeAreaView>
  );
}
