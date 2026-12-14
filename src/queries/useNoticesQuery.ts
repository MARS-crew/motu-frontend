import { useQuery } from '@tanstack/react-query';

import { getNotices } from '@/apis/notice';
import { NOTICE_PAGE_SIZE } from '@/constants/notice';
import { toNoticeListItem } from '@/utils/notice';

// stockId가 null이면 서비스·상품 공지를 모두 조회합니다.
export const useNoticesQuery = (page: number, stockId: number | null) =>
  useQuery({
    queryKey: ['notices', 'list', stockId, page],
    queryFn: () => getNotices({ page, size: NOTICE_PAGE_SIZE, stockId: stockId ?? undefined }),
    select: (data) => ({
      notices: data.items.map(toNoticeListItem),
      totalPages: Math.ceil(data.totalCount / NOTICE_PAGE_SIZE),
    }),
    // 페이지를 넘기는 동안 이전 페이지를 유지해 목록이 깜빡이지 않게 합니다. 대상 상품이 바뀌면 다른 목록이라 유지하지 않습니다.
    placeholderData: (previousData, previousQuery) =>
      previousQuery?.queryKey[2] === stockId ? previousData : undefined,
  });
