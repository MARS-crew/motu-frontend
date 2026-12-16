import { api } from '@/apis/instance';
import { listingApplicationDetailSchema } from '@/schemas/listingApplicationDetailSchema';
import {
  listingApplicationListSchema,
  type ListingApplicationServerStatus,
} from '@/schemas/listingApplicationListSchema';
import type { ApiResponse } from '@/types/api';

export async function getListingApplicationDetail(id: number, signal?: AbortSignal) {
  const { data } = await api.get<ApiResponse<unknown>>(`/listing-applications/${id}`, { signal });
  return listingApplicationDetailSchema.parse(data.data);
}

type GetListingApplicationsParams = {
  cursor?: string;
  size: number;
  status?: ListingApplicationServerStatus;
};

// 임시저장부터 만료까지 본인의 모든 상장 신청을 조회합니다.
export async function getListingApplications(
  { cursor, size, status }: GetListingApplicationsParams,
  signal?: AbortSignal,
) {
  const { data } = await api.get<ApiResponse<unknown>>('/listing-applications', {
    params: { size, ...(cursor ? { cursor } : {}), ...(status ? { status } : {}) },
    signal,
  });
  return listingApplicationListSchema.parse(data.data);
}
