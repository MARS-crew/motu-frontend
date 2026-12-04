import { z } from 'zod';

// 푸시 기기 등록·갱신 요청입니다. refreshToken은 현재 로그인 세션을 증명합니다.
export const pushInstallationRequestSchema = z.object({
  expoPushToken: z.string().regex(/^(ExpoPushToken|ExponentPushToken)\[[A-Za-z0-9_-]+\]$/),
  platform: z.enum(['android', 'ios']),
  projectId: z.uuid(),
  refreshToken: z.string().min(1),
});

export const pushInstallationResponseSchema = z.object({
  installationId: z.uuid(),
  isActive: z.boolean(),
  version: z.number().int(),
});

// 푸시 data: notificationId·type·stockId를 받습니다. 형식이 다르면 화면 이동 없이 무시합니다.
export const pushNotificationDataSchema = z.object({
  notificationId: z.coerce.number().int().positive(),
  type: z.enum(['ORDER', 'PRICE']),
  stockId: z.coerce.number().int().positive().optional(),
});

export const notificationSettingsSchema = z.object({
  isPushEnabled: z.boolean(),
  nightPushEnabled: z.boolean(),
  canChangeNightPush: z.boolean(),
  timeZone: z.string(),
  nightStart: z.string(),
  nightEnd: z.string(),
});

// 바꿀 항목만 보냅니다.
export const notificationSettingsUpdateSchema = z
  .object({
    isPushEnabled: z.boolean().optional(),
    nightPushEnabled: z.boolean().optional(),
  })
  .strict();

export type PushInstallationRequest = z.infer<typeof pushInstallationRequestSchema>;
export type NotificationSettings = z.infer<typeof notificationSettingsSchema>;
export type NotificationSettingsUpdate = z.infer<typeof notificationSettingsUpdateSchema>;
