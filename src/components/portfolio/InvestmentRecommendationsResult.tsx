import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { getInvestmentRecommendationsError } from '@/apis/investmentRecommendations';
import { LoginRequiredBox } from '@/components/home/LoginRequiredBox';
import { AiAnalysisEmpty } from '@/components/portfolio/AiAnalysisEmpty';
import { AiRecommendationSection } from '@/components/portfolio/AiRecommendationSection';
import { useInvestmentRecommendationsQuery } from '@/queries/useInvestmentRecommendationsQuery';
import { useAuthStore } from '@/stores/useAuthStore';

type InvestmentRecommendationsResultProps = {
  onInvestPress: () => void;
  onProductPress: (stockId: number) => void;
};

export function InvestmentRecommendationsResult({
  onInvestPress,
  onProductPress,
}: InvestmentRecommendationsResultProps) {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const query = useInvestmentRecommendationsQuery();
  if (!isLoggedIn) return <LoginRequiredBox />;
  if (query.isPending) return <ActivityIndicator className="py-20" />;
  if (query.data?.status === 'ready')
    return (
      <AiRecommendationSection
        products={query.data.recommendations}
        onProductPress={onProductPress}
      />
    );
  if (query.data?.status === 'empty') {
    const [title, ...description] = query.data.message.split('. ');
    return (
      <AiAnalysisEmpty
        title={`${title}.`}
        description={description.join('. ')}
        onInvestPress={onInvestPress}
      />
    );
  }
  if (!query.isError) return null;
  return (
    <View className="gap-[16px]">
      <Text
        accessibilityRole="header"
        className="font-pretendard-bold text-[13px] leading-[19.5px] text-motu-black text-no-font-padding"
      >
        AI 상품 추천
      </Text>
      <Text
        accessibilityLiveRegion="polite"
        className="font-pretendard text-[12px] leading-[19.5px] text-motu-grey"
      >
        {getInvestmentRecommendationsError(query.error) ??
          'AI 상품 추천을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'}
      </Text>
      <Pressable
        accessibilityRole="button"
        onPress={() => void query.refetch()}
        className="min-h-[44px] items-center justify-center rounded-[8px] border border-motu-grey-lighter"
      >
        <Text className="font-pretendard-semibold text-[12px] text-motu-black">다시 시도</Text>
      </Pressable>
    </View>
  );
}
