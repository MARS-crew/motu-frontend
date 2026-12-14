import { ASSET_COMPOSITION_COLORS } from '@/constants/portfolioPreview';
import type {
  AssetCompositionItem,
  Holding,
  HoldingSort,
  Portfolio,
  PortfolioItem,
} from '@/types/portfolio';
import { formatDashDateTime } from '@/utils/formatDate';

// 포트폴리오 API 응답을 화면에서 쓰는 형태로 바꿉니다.
export const toPortfolio = (portfolio: PortfolioItem): Portfolio => ({
  summary: {
    totalAsset: portfolio.totalAsset,
    cash: portfolio.cash,
    valuation: portfolio.evaluationAmount,
    purchaseAmount: portfolio.purchaseAmount,
    profit: portfolio.profitLoss,
    profitRate: portfolio.profitRate,
    updatedAt: formatDashDateTime(portfolio.baseTime),
  },
  holdings: portfolio.holdings.map((holding) => ({
    id: holding.stockId,
    name: holding.name,
    logoImageUrl: holding.logoImageUrl,
    valuation: holding.evaluationAmount,
    returnRate: holding.profitRate,
    tradeAmount: holding.tradeAmount,
    changeRate: holding.changeRate,
    volume: holding.volume,
    listingDate: holding.listingDate,
  })),
});

// 예수금과 평가금액 상위 종목을 보여주고, 색이 모자라면 나머지 종목은 '기타'로 묶습니다.
export const getAssetComposition = (cash: number, holdings: Holding[]): AssetCompositionItem[] => {
  const sortedHoldings = holdings
    .filter((holding) => holding.valuation > 0)
    .sort((a, b) => b.valuation - a.valuation);
  const holdingColorCount = ASSET_COMPOSITION_COLORS.length - 1;
  const hasOthers = sortedHoldings.length > holdingColorCount;
  const visibleHoldings = sortedHoldings.slice(
    0,
    hasOthers ? holdingColorCount - 1 : holdingColorCount,
  );
  const othersValue = sortedHoldings
    .slice(visibleHoldings.length)
    .reduce((sum, holding) => sum + holding.valuation, 0);

  const items = [
    { id: 'cash', label: '예수금', value: Math.max(0, cash) },
    ...visibleHoldings.map((holding) => ({
      id: `stock-${holding.id}`,
      label: holding.name,
      value: holding.valuation,
    })),
    ...(hasOthers ? [{ id: 'others', label: '기타', value: othersValue }] : []),
  ];

  return items.map((item, index) => ({ ...item, color: ASSET_COMPOSITION_COLORS[index] }));
};

const HOLDING_COMPARATORS: Record<HoldingSort, (a: Holding, b: Holding) => number> = {
  tradeAmount: (a, b) => b.tradeAmount - a.tradeAmount,
  rateDesc: (a, b) => b.changeRate - a.changeRate,
  rateAsc: (a, b) => a.changeRate - b.changeRate,
  volume: (a, b) => b.volume - a.volume,
  recent: (a, b) => Date.parse(b.listingDate) - Date.parse(a.listingDate),
};

// 당일 거래가 없으면 거래대금·거래량·등락률이 모두 0이라, 값이 같은 종목은 평가금액 많은순으로 보여줍니다.
export const sortHoldings = (holdings: Holding[], sort: HoldingSort) =>
  [...holdings].sort((a, b) => HOLDING_COMPARATORS[sort](a, b) || b.valuation - a.valuation);
