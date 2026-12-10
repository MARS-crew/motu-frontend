import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { getInvestmentCoachingError } from '@/apis/investmentCoaching';
import { LoginRequiredBox } from '@/components/home/LoginRequiredBox';
import { AiAnalysisEmpty } from '@/components/portfolio/AiAnalysisEmpty';
import { InvestmentCoachSection } from '@/components/portfolio/InvestmentCoachSection';
import { useInvestmentCoachingQuery } from '@/queries/useInvestmentCoachingQuery';
import { useAuthStore } from '@/stores/useAuthStore';

type InvestmentCoachingResultProps = {
  onInvestPress: () => void;
};

export function InvestmentCoachingResult({ onInvestPress }: InvestmentCoachingResultProps) {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const query = useInvestmentCoachingQuery();
  if (!isLoggedIn) return <LoginRequiredBox />;
  if (query.isPending) return <ActivityIndicator className="py-20" />;
  if (query.data?.status === 'ready')
    return (
      <InvestmentCoachSection
        title={query.data.coaching.coaching_title}
        description={query.data.coaching.coaching_message}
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
        AI 투자 코치
      </Text>
      <Text
        accessibilityLiveRegion="polite"
        className="font-pretendard text-[12px] leading-[19.5px] text-motu-grey"
      >
        {getInvestmentCoachingError(query.error) ??
          'AI 코칭을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.'}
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
