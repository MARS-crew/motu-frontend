import { z } from 'zod';

export const investmentCoachingRequestSchema = z.object({
  access_token: z.string().min(1).max(4096),
});
export const investmentCoachingSchema = z.object({
  concentration_level: z.enum(['LOW', 'MEDIUM', 'HIGH']),
  largest_holding_name: z.string().min(1),
  largest_holding_ratio: z.number().min(0).max(100),
  holding_count: z.number().int().positive(),
  coaching_title: z.string().min(1),
  coaching_message: z.string().min(1),
});
export type InvestmentCoaching = z.infer<typeof investmentCoachingSchema>;
