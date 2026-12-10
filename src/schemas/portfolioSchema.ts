import { z } from 'zod';

export const portfolioHoldingSchema = z.object({
  stockId: z.number().int().positive(),
  stockCode: z.string(),
  name: z.string(),
  logoImageUrl: z.string().nullable(),
  tradeStatus: z.enum(['PENDING', 'ACTIVE', 'PAUSED', 'CLOSED']),
  qty: z.number().nonnegative().finite(),
  sellableQty: z.number().nonnegative().finite(),
  avgPrice: z.number().nonnegative().finite(),
  currentPrice: z.number().nonnegative().finite(),
  changeAmount: z.number().finite(),
  changeRate: z.number().finite(),
  volume: z.number().nonnegative().finite(),
  tradeAmount: z.number().nonnegative().finite(),
  listingDate: z.iso.datetime({ offset: true }),
  purchaseAmount: z.number().nonnegative().finite(),
  evaluationAmount: z.number().nonnegative().finite(),
  profitLoss: z.number().finite(),
  profitRate: z.number().finite(),
  assetRatio: z.number().min(0).max(100),
});
export const portfolioSchema = z.object({
  totalAsset: z.number().nonnegative().finite(),
  cash: z.number().nonnegative().finite(),
  lockedCash: z.number().nonnegative().finite(),
  availableCash: z.number().nonnegative().finite(),
  evaluationAmount: z.number().nonnegative().finite(),
  purchaseAmount: z.number().nonnegative().finite(),
  profitLoss: z.number().finite(),
  profitRate: z.number().finite(),
  cashRatio: z.number().min(0).max(100),
  holdings: z.array(portfolioHoldingSchema),
  baseTime: z.iso.datetime({ offset: true }),
});
export type PortfolioHoldingItem = z.infer<typeof portfolioHoldingSchema>;
export type PortfolioItem = z.infer<typeof portfolioSchema>;
