import { Image } from 'expo-image';
import { cssInterop } from 'nativewind';
import { Text, View } from 'react-native';

import { TRADE_STATUS_STYLES } from '@/constants/tradeStatus';
import type { ProductDetail } from '@/types/product';
import { formatPoint } from '@/utils/formatNumber';

cssInterop(Image, { className: 'style' });

type ProductSummaryProps = {
  product: ProductDetail;
  // 차트·주문 창과 같은 실시간 현재가입니다.
  currentPrice: number;
};

export function ProductSummary({ product, currentPrice }: ProductSummaryProps) {
  const tradeStatus = TRADE_STATUS_STYLES[product.tradeStatus];

  return (
    <View className="px-6 pt-0.5">
      <View className="flex-row items-center gap-2">
        {product.logoImageUrl ? (
          <Image
            source={{ uri: product.logoImageUrl }}
            contentFit="cover"
            className="h-6 w-6 rounded-full"
          />
        ) : (
          // 종목별 색상은 서버 데이터라 style로 지정하고, 한글이 위로 치우쳐 보여서 위 패딩으로 가운데를 맞춥니다.
          <View
            className="h-6 w-6 items-center justify-center rounded-full bg-motu-black pt-0.5"
            style={product.color ? { backgroundColor: product.color } : undefined}
          >
            <Text className="font-pretendard-semibold text-[11px] leading-[14px] text-white">
              {product.name.charAt(0)}
            </Text>
          </View>
        )}
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          className="flex-shrink font-pretendard-bold text-lg leading-6 text-motu-black"
        >
          {product.name}
        </Text>
        {/* 칩은 높이를 고정하고 글자 위아래 여백(font padding)을 없애, 플랫폼과 관계없이 위아래 여백을 같게 맞춥니다. 높이가 고정이라 기기 글자 크기 설정은 따르지 않습니다. */}
        <View className="h-[18px] justify-center rounded-full bg-motu-grey-lighter px-2">
          <Text
            allowFontScaling={false}
            className="font-pretendard-medium text-[11px] leading-[14px] text-motu-grey text-no-font-padding text-vertical-center"
          >
            {product.category}
          </Text>
        </View>
      </View>
      <Text className="pt-0.5 font-pretendard-medium text-xs leading-4 text-motu-grey">
        {product.description}
      </Text>
      <Text className="pt-1.5 font-pretendard-bold text-2xl leading-8 text-motu-black">
        {formatPoint(currentPrice)}
      </Text>
      <Text
        className={`pt-1.5 font-pretendard-bold text-[13px] leading-[18px] ${tradeStatus.textClassName}`}
      >
        {tradeStatus.label}
      </Text>
    </View>
  );
}
