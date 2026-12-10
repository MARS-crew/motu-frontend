import { z } from 'zod';

export const investmentProfileRequestSchema = z.object({
  access_token: z.string().min(1).max(4096),
  from_date: z.iso.date().nullable().optional(),
  to_date: z.iso.date().nullable().optional(),
});
export const investmentProfileSchema = z.object({
  profile_type: z.enum([
    '안정 추구형',
    '균형 추구형',
    '성장 추구형',
    '수익 추구형',
    '분산 투자형',
    '집중 투자형',
    '단기 매매형',
    '장기 보유형',
  ]),
  summary: z.string().min(1),
  data_period: z.string(),
  trade_count: z.number().int().min(10),
});
export type InvestmentProfile = z.infer<typeof investmentProfileSchema>;
