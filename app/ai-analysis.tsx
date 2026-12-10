import { Image } from 'expo-image';
import { router } from 'expo-router';
import { cssInterop } from 'nativewind';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { getInvestmentProfileError } from '@/apis/investmentProfile';
import { LoginRequiredBox } from '@/components/home/LoginRequiredBox';
import { AiAnalysisEmpty } from '@/components/portfolio/AiAnalysisEmpty';
import { AssetCompositionCard } from '@/components/portfolio/AssetCompositionCard';
import { InvestmentRecommendationsResult } from '@/components/portfolio/InvestmentRecommendationsResult';
import { InvestmentCoachingResult } from '@/components/portfolio/InvestmentCoachingResult';
import { InvestmentProfileCard } from '@/components/portfolio/InvestmentProfileCard';
import { useInvestmentProfileQuery } from '@/queries/useInvestmentProfileQuery';
import { usePortfolioQuery } from '@/queries/usePortfolioQuery';
import { useAuthStore } from '@/stores/useAuthStore';
import { getAssetComposition } from '@/utils/portfolio';

cssInterop(Image, { className: 'style' });

export default function AiAnalysisScreen() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const analysis = useInvestmentProfileQuery();
  const portfolio = usePortfolioQuery();

  const profile = analysis.data?.status === 'ready' ? analysis.data.profile : null;
  const composition = portfolio.data
    ? getAssetComposition(portfolio.data.summary.cash, portfolio.data.holdings)
    : [];

  const handleBack = () => router.dismissTo('/portfolio');
  const handleInvestPress = () => router.dismissTo('/market');
  const handleProductPress = (stockId: number) =>
    router.push({ pathname: '/product/[id]', params: { id: String(stockId) } });

  return (
    <SafeAreaView className="flex-1 bg-motu-bg">
      <View className="mx-auto w-full max-w-[393px] flex-1">
        <View className="shrink-0 flex-row items-center gap-[8px] pb-[16px] pl-[14px] pr-[24px] pt-[32px]">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="뒤로가기"
            onPress={handleBack}
            hitSlop={4}
            className="h-[36px] w-[36px] items-center justify-center rounded-full active:opacity-60"
          >
            <Image
              source={require('../assets/icons/my/security/back.svg')}
              className="h-[24px] w-[24px]"
              contentFit="contain"
              accessible={false}
            />
          </Pressable>
          <Text
            accessibilityRole="header"
            className="flex-1 font-pretendard-bold text-[17px] leading-[25.5px] text-motu-black text-no-font-padding"
          >
            AI 분석
          </Text>
        </View>

        <ScrollView
          className="flex-1"
          contentContainerClassName="px-[24px] pb-[32px] pt-[8px]"
          showsVerticalScrollIndicator={false}
        >
          {!isLoggedIn ? (
            <LoginRequiredBox />
          ) : (
            <View className="gap-[24px]">
              {analysis.isPending ? (
                <ActivityIndicator className="py-20" />
              ) : profile ? (
                <View className="gap-[24px]">
                  <InvestmentProfileCard
                    title={profile.profile_type}
                    description={profile.summary}
                    period={profile.data_period}
                    tradeCount={profile.trade_count}
                  />
                  {portfolio.data && (
                    <AssetCompositionCard
                      items={composition}
                      valuation={portfolio.data.summary.valuation}
                    />
                  )}
                </View>
              ) : analysis.data?.status === 'insufficient' ? (
                <AiAnalysisEmpty onInvestPress={handleInvestPress} />
              ) : analysis.isError ? (
                <View className="gap-[16px]">
                  <Text
                    accessibilityLiveRegion="polite"
                    className="font-pretendard text-[12px] leading-[19.5px] text-motu-grey"
                  >
                    {getInvestmentProfileError(analysis.error) ??
                      'AI 분석을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'}
                  </Text>
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => void analysis.refetch()}
                    className="min-h-[44px] items-center justify-center rounded-[8px] border border-motu-grey-lighter"
                  >
                    <Text className="font-pretendard-semibold text-[12px] text-motu-black">
                      다시 시도
                    </Text>
                  </Pressable>
                </View>
              ) : null}

              <InvestmentCoachingResult onInvestPress={handleInvestPress} />
              <InvestmentRecommendationsResult
                onInvestPress={handleInvestPress}
                onProductPress={handleProductPress}
              />
            </View>
          )}
        </ScrollView>
      </View>
    </SafeAreaView>
  );
}
