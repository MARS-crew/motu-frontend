import { z } from 'zod';

export const MIN_ORDER_QUANTITIES = ['1', '5', '10', '50', '100'] as const;
export const PRICE_TICK_SIZES = ['1', '5', '10', '50', '100'] as const;

const positiveInteger = (message: string) =>
  z
    .string()
    .trim()
    .min(1, message)
    .max(40, '40자 이하로 입력해 주세요.')
    .refine(
      (value) =>
        !value ||
        (/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(value) &&
          Number.isSafeInteger(Number(value.replaceAll(',', ''))) &&
          Number(value.replaceAll(',', '')) > 0),
      '0보다 큰 정수를 입력해 주세요.',
    );

// 'YYYY.MM.DD HH:mm' 형식의 한국 시간을 Date로 바꾸고, 올바르지 않으면 null을 돌려줍니다.
export function parseTradingStartAt(value: string) {
  if (!/^\d{4}\.\d{2}\.\d{2} \d{2}:\d{2}$/.test(value)) return null;
  const date = new Date(`${value.slice(0, 10).replaceAll('.', '-')}T${value.slice(11)}:00+09:00`);
  if (Number.isNaN(date.getTime())) return null;
  const [year, month, day, hour, minute] = value.split(/[. :]/).map(Number);
  const daysInMonth = new Date(year, month, 0).getDate();
  const isValid =
    month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth && hour <= 23 && minute <= 59;
  return isValid ? date : null;
}

export const listingTradingInfoSchema = z.object({
  listingPrice: positiveInteger('희망 상장가를 입력해 주세요.'),
  totalQuantity: positiveInteger('총 발행 수량을 입력해 주세요.'),
  minimumOrderQuantity: z.enum(MIN_ORDER_QUANTITIES, { error: '최소 주문 수량을 선택해 주세요.' }),
  tickSize: z.enum(PRICE_TICK_SIZES, { error: '호가 단위를 선택해 주세요.' }),
  tradingStartAt: z
    .string()
    .refine((value) => parseTradingStartAt(value) !== null, '날짜와 시간을 선택해 주세요.')
    .refine((value) => {
      const date = parseTradingStartAt(value);
      return date === null || date.getTime() > Date.now();
    }, '거래 시작일시는 현재 시각 이후로 선택해 주세요.'),
  priceReason: z
    .string()
    .trim()
    .min(1, '가격 산정 근거를 입력해 주세요.')
    .max(5000, '가격 산정 근거는 5,000자 이하로 입력해 주세요.'),
});

export type ListingTradingInfoForm = z.infer<typeof listingTradingInfoSchema>;
