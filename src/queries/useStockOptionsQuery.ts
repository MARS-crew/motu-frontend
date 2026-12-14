import { useQuery } from '@tanstack/react-query';

import { getStocks } from '@/apis/stock';
import type { StockItem } from '@/types/stock';

const STOCK_OPTIONS_PAGE_SIZE = 50;

// 상품 선택 목록에 쓰는 전체 상품입니다. 목록 API가 커서 방식이라 마지막 페이지까지 이어서 불러옵니다.
export const useStockOptionsQuery = () =>
  useQuery({
    queryKey: ['stocks', 'options'],
    queryFn: async () => {
      const stocks: StockItem[] = [];
      let cursor: string | undefined;
      do {
        const page = await getStocks({
          cursor,
          size: STOCK_OPTIONS_PAGE_SIZE,
          sort: 'LISTING_DATE',
        });
        stocks.push(...page.items);
        cursor = page.nextCursor ?? undefined;
      } while (cursor);
      return stocks;
    },
    select: (stocks) =>
      stocks
        .map((stock) => ({ id: stock.stockId, name: stock.name }))
        .sort((a, b) => a.name.localeCompare(b.name, 'ko')),
  });
