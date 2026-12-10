import { z } from 'zod';

export const investmentRecommendationsRequestSchema = z.object({
  access_token: z.string().min(1).max(4096),
});
export const recommendedProductSchema = z.object({
  stock_id: z.number().int().positive(),
  name: z.string().min(1),
  category: z.string(),
  current_price: z.string(),
  reason: z.string().min(1),
});
export const investmentRecommendationsSchema = z.object({
  recommendations: z.array(recommendedProductSchema).length(2),
});
export type RecommendedProduct = z.infer<typeof recommendedProductSchema>;
