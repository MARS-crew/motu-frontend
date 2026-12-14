import themeColors from '@/constants/themeColors.json';
import type { HoldingSort } from '@/types/portfolio';

// '전체'는 기본 정렬인 거래대금 많은순입니다. (화면설계서 USR-PF-01)
export const HOLDING_SORT_OPTIONS: { label: string; value: HoldingSort }[] = [
  { label: '전체', value: 'tradeAmount' },
  { label: '등락률 높은순', value: 'rateDesc' },
  { label: '등락률 낮은순', value: 'rateAsc' },
  { label: '거래량 많은순', value: 'volume' },
  { label: '최근 상장순', value: 'recent' },
];

// 자산 구성 차트 색상입니다. 예수금 다음으로 평가금액이 큰 종목 순서대로 쓰고, 마지막 색은 '기타'에 씁니다.
export const ASSET_COMPOSITION_COLORS = [
  themeColors['motu-black'],
  themeColors['motu-red'],
  themeColors['motu-amber'],
  themeColors['motu-green'],
  themeColors['motu-grey'],
  themeColors['motu-brown'],
  themeColors['motu-slate'],
];
