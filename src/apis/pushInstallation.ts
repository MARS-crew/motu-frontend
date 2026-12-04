import { api } from '@/apis/instance';
import {
  pushInstallationRequestSchema,
  pushInstallationResponseSchema,
  type PushInstallationRequest,
} from '@/schemas/pushSchema';
import type { ApiResponse } from '@/types/api';

export const putPushInstallation = async (
  installationId: string,
  body: PushInstallationRequest,
) => {
  const { data } = await api.put<ApiResponse<unknown>>(
    `/users/me/push-installations/${installationId}`,
    pushInstallationRequestSchema.parse(body),
  );
  return pushInstallationResponseSchema.parse(data.data);
};

export const deletePushInstallation = async (installationId: string) => {
  await api.delete(`/users/me/push-installations/${installationId}`);
};
