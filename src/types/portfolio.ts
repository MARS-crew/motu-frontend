export type { PortfolioHoldingItem, PortfolioItem } from '@/schemas/portfolioSchema';

export type Holding = {
  id: number;
  name: string;
  logoImageUrl: string | null;
  valuation: number;
  returnRate: number;
  volume: number;
  listingDate: string;
};

export type HoldingSort = 'valuation' | 'rateDesc' | 'rateAsc' | 'volume' | 'recent';

export type PortfolioSummary = {
  totalAsset: number;
  cash: number;
  valuation: number;
  purchaseAmount: number;
  profit: number;
  profitRate: number;
  updatedAt: string;
};

export type Portfolio = {
  summary: PortfolioSummary;
  holdings: Holding[];
};

export type AssetCompositionItem = {
  id: string;
  label: string;
  value: number;
  color: string;
};
