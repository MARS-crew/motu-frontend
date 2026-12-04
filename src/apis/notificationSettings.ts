import { api } from '@/apis/instance';
import {
  notificationSettingsSchema,
  notificationSettingsUpdateSchema,
  type NotificationSettingsUpdate,
} from '@/schemas/pushSchema';
import type { ApiResponse } from '@/types/api';

export const getNotificationSettings = async () => {
  const { data } = await api.get<ApiResponse<unknown>>('/users/me/notification-settings');
  return notificationSettingsSchema.parse(data.data);
};

export const patchNotificationSettings = async (body: NotificationSettingsUpdate) => {
  const { data } = await api.patch<ApiResponse<unknown>>(
    '/users/me/notification-settings',
    notificationSettingsUpdateSchema.parse(body),
  );
  return notificationSettingsSchema.parse(data.data);
};
