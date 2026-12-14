import { Pressable, Text, View } from 'react-native';

type ConnectionNoticeProps = {
  message: string;
  isRetrying: boolean;
  onRetry: () => void;
};

// 이전에 받은 데이터를 보여 주는 동안, 최신 정보가 아님을 알리고 다시 시도할 수 있게 합니다.
export function ConnectionNotice({ message, isRetrying, onRetry }: ConnectionNoticeProps) {
  return (
    <View
      accessibilityLiveRegion="polite"
      className="flex-row items-center justify-between gap-3 rounded-xl border border-motu-grey-lighter bg-white px-4 py-3"
    >
      <Text className="flex-1 font-pretendard-medium text-xs leading-[18px] text-motu-black">
        {message}
      </Text>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: isRetrying }}
        onPress={onRetry}
        disabled={isRetrying}
        hitSlop={12}
        className="active:opacity-60"
      >
        <Text className="font-pretendard-bold text-xs leading-[18px] text-motu-black">
          {isRetrying ? '불러오는 중…' : '다시 시도'}
        </Text>
      </Pressable>
    </View>
  );
}
