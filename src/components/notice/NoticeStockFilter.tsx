import { Image } from 'expo-image';
import { cssInterop } from 'nativewind';
import { useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';

cssInterop(Image, { className: 'style' });

type NoticeStockFilterProps = {
  stocks: { id: number; name: string }[];
  // null이면 전체입니다.
  value: number | null;
  onValueChange: (stockId: number | null) => void;
};

// 대상 상품을 고르면 해당 상품의 공지만 보여줍니다. (화면설계서 ADM-NTC-01 '사용자 공지 목록 · 필터 예시')
export function NoticeStockFilter({ stocks, value, onValueChange }: NoticeStockFilterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const options = [{ id: null, name: '전체' }, ...stocks];
  const selectedName = options.find((option) => option.id === value)?.name ?? '전체';

  const handleSelect = (stockId: number | null) => {
    onValueChange(stockId);
    setIsOpen(false);
  };

  return (
    <View className="gap-2">
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        accessibilityLabel={`대상 상품 선택, 현재 ${selectedName}`}
        onPress={() => setIsOpen((previousIsOpen) => !previousIsOpen)}
        className="h-[42px] flex-row items-center gap-2 rounded-lg border border-motu-grey-lighter bg-white px-[15px] active:opacity-80"
      >
        <Text className="font-pretendard-medium text-[13px] leading-5 text-motu-grey">
          대상 상품
        </Text>
        <Text
          numberOfLines={1}
          className="flex-1 font-pretendard-medium text-[13px] leading-5 text-motu-black"
        >
          {selectedName}
        </Text>
        <Image
          source={require('../../../assets/icons/sort/chevronDown.svg')}
          contentFit="contain"
          className={`h-4 w-4 ${isOpen ? '' : 'rotate-180'}`}
        />
      </Pressable>

      {/* Android는 부모 영역 밖에 겹쳐 띄운 목록에 스크롤 터치를 넘기지 않아, 겹치지 않고 아래로 펼칩니다. */}
      {isOpen && (
        <View className="overflow-hidden rounded-xl border border-motu-grey-lighter bg-white">
          <ScrollView
            nestedScrollEnabled
            className="max-h-[240px]"
            contentContainerClassName="py-[5px]"
          >
            {options.map((option) => {
              const isSelected = option.id === value;

              return (
                <Pressable
                  key={option.id ?? 'all'}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => handleSelect(option.id)}
                  className="min-h-9 flex-row items-center justify-between gap-2 px-[15px] active:opacity-60"
                >
                  <Text
                    numberOfLines={1}
                    className={`flex-1 font-pretendard-medium text-xs leading-4 ${
                      isSelected ? 'text-motu-black' : 'text-motu-grey'
                    }`}
                  >
                    {option.name}
                  </Text>
                  {isSelected && (
                    <Text className="font-pretendard-medium text-xs leading-4 text-motu-black">
                      ✓
                    </Text>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}
