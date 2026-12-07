import { Redirect, router } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';

import { MySettingsLayout } from '@/components/my/MySettingsLayout';
import { NotificationPreferenceRow } from '@/components/my/NotificationPreferenceRow';
import { Toast } from '@/components/Toast';
import {
  useNotificationSettingsQuery,
  useUpdateNotificationSettingsMutation,
} from '@/queries/useNotificationSettingsQuery';
import type { NotificationSettingsUpdate } from '@/schemas/pushSchema';
import { useAuthStore } from '@/stores/useAuthStore';
import { getAuthError } from '@/utils/authError';

const NIGHT_REQUIRES_PUSH_MESSAGE = '야간 푸시 알림은 푸시 알림을 켠 뒤에 설정할 수 있어요.';
const UPDATE_FAILED_MESSAGE = '알림 설정을 저장하지 못했어요. 잠시 후 다시 시도해 주세요.';

export default function NotificationSettingsScreen() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const { data: settings, isLoading, isError } = useNotificationSettingsQuery();
  const updateSettings = useUpdateNotificationSettingsMutation();
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const handleToastHide = useCallback(() => setToastMessage(null), []);

  if (!isLoggedIn) return <Redirect href="/login" />;

  // 바꿀 항목만 보내고, 요청 중에는 다른 조작을 막습니다.
  const updatePreference = (body: NotificationSettingsUpdate) => {
    if (updateSettings.isPending) return;
    updateSettings.mutate(body, {
      onError: (error) => {
        const code = getAuthError(error)?.code;
        setToastMessage(
          code === 'NOTIFICATION_SETTINGS_NIGHT_REQUIRES_PUSH'
            ? NIGHT_REQUIRES_PUSH_MESSAGE
            : UPDATE_FAILED_MESSAGE,
        );
      },
    });
  };

  // 전체 푸시를 꺼도 야간 동의값은 서버에 그대로 남습니다.
  const handlePushToggle = () => {
    if (settings) updatePreference({ isPushEnabled: !settings.isPushEnabled });
  };
  const handleNightPushToggle = () => {
    if (settings?.canChangeNightPush) {
      updatePreference({ nightPushEnabled: !settings.nightPushEnabled });
    }
  };

  const renderSettings = () => {
    if (isLoading) return <ActivityIndicator className="py-10" />;
    if (isError || !settings) {
      return (
        <Text className="py-10 text-center font-pretendard-medium text-xs leading-4 text-motu-grey">
          알림 설정을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.
        </Text>
      );
    }

    return (
      <View className="gap-[16px]">
        <View className="overflow-hidden rounded-[16px] border border-motu-grey-lighter bg-motu-surface-card">
          <NotificationPreferenceRow
            title="푸시 알림"
            description="주문 체결 알림, 목표가 알림"
            isEnabled={settings.isPushEnabled}
            onToggle={handlePushToggle}
            isPrimary
          />
          <NotificationPreferenceRow
            title="야간 푸시 알림 동의"
            description="야간 중 푸시 알림 (21:00 - 08:00)"
            isEnabled={settings.isPushEnabled && settings.nightPushEnabled}
            isDisabled={!settings.canChangeNightPush}
            onToggle={handleNightPushToggle}
          />
        </View>
        <Text className="px-[4px] font-pretendard text-[11.5px] leading-[17.25px] text-motu-grey text-no-font-padding">
          야간 푸시 알림 동의는 푸시 알림을 켠 경우에만 설정할 수 있어요.
        </Text>
      </View>
    );
  };

  return (
    <MySettingsLayout
      title="알림 설정"
      onBack={() => router.dismissTo('/my')}
      overlay={
        <View pointerEvents="none" className="absolute inset-x-0 bottom-[40px]">
          <Toast message={toastMessage} onHide={handleToastHide} />
        </View>
      }
    >
      {renderSettings()}
    </MySettingsLayout>
  );
}
