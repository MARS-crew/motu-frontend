import { Text, View } from 'react-native';

import { TRADE_STATUS_STYLES } from '@/constants/tradeStatus';
import type { TradeStatus } from '@/types/product';

type TradeStatusNoticeProps = {
  tradeStatus: TradeStatus;
  notice: string;
};

// 거래 중지·종료 때 관리자가 입력한 안내문입니다. (화면설계서 ADM-PRD-05 '거래 종료 안내')
export function TradeStatusNotice({ tradeStatus, notice }: TradeStatusNoticeProps) {
  return (
    <View className="rounded-xl border border-motu-grey-lighter bg-white p-4">
      <Text className="font-pretendard-bold text-[13px] leading-[18px] text-motu-black">
        {TRADE_STATUS_STYLES[tradeStatus].label} 안내
      </Text>
      <Text className="pt-1.5 font-pretendard-medium text-xs leading-[18px] text-motu-black">
        {notice}
      </Text>
      <Text className="pt-0.5 font-pretendard-medium text-xs leading-[18px] text-motu-grey">
        신규 주문을 할 수 없습니다.
      </Text>
    </View>
  );
}
