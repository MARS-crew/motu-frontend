import { useQueryClient } from '@tanstack/react-query';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { Platform } from 'react-native';

import { patchNotificationRead } from '@/apis/notification';
import { pushNotificationDataSchema } from '@/schemas/pushSchema';
import { useAuthStore } from '@/stores/useAuthStore';
import { registerPushInstallation, setupPushChannel } from '@/utils/pushRegistration';

const isPushPlatform = Platform.OS === 'android' || Platform.OS === 'ios';

// 앱을 보고 있을 때도 체결·목표가 알림을 배너로 보여 줍니다.
if (isPushPlatform) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// 세션 복원 뒤 루트에서 한 번 사용합니다. 기기 등록, 수신 시 알림 목록 갱신, 알림을 눌렀을 때 화면 이동을 맡습니다.
export function usePushNotifications() {
  const queryClient = useQueryClient();
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  const handledIdsRef = useRef(new Set<number>());

  // 로그인·세션 복원·계정 전환 때 등록하고, 기기 토큰이 바뀌면 다시 등록합니다.
  useEffect(() => {
    if (!isPushPlatform) return;
    if (!isLoggedIn) {
      void setupPushChannel();
      return;
    }
    void registerPushInstallation();
    const subscription = Notifications.addPushTokenListener(() => {
      void registerPushInstallation();
    });
    return () => subscription.remove();
  }, [isLoggedIn]);

  useEffect(() => {
    if (!isPushPlatform) return;

    // 수신만으로는 읽음 처리하지 않고 목록·미확인 수만 새로 불러옵니다.
    const receivedSubscription = Notifications.addNotificationReceivedListener(() => {
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
      // 목표가 알림은 울리면 꺼지므로, 상품 상세의 알림 상태도 새로 불러옵니다.
      void queryClient.invalidateQueries({ queryKey: ['price-alerts'] });
    });

    // 같은 알림이 두 번 와도 한 번만 처리합니다.
    const handleResponse = (response: Notifications.NotificationResponse) => {
      const parsed = pushNotificationDataSchema.safeParse(
        response.notification.request.content.data,
      );
      if (!parsed.success || !useAuthStore.getState().isLoggedIn) return;
      const { notificationId, stockId } = parsed.data;
      if (handledIdsRef.current.has(notificationId)) return;
      handledIdsRef.current.add(notificationId);
      void queryClient.invalidateQueries({ queryKey: ['price-alerts'] });

      void patchNotificationRead(notificationId)
        .catch(() => undefined)
        .finally(() => queryClient.invalidateQueries({ queryKey: ['notifications'] }));
      if (stockId) {
        router.push({ pathname: '/product/[id]', params: { id: String(stockId) } });
      } else {
        router.push('/notification');
      }
    };

    // 알림을 눌러 앱이 처음 실행된 경우입니다.
    const lastResponse = Notifications.getLastNotificationResponse();
    if (lastResponse) {
      handleResponse(lastResponse);
      Notifications.clearLastNotificationResponse();
    }
    const responseSubscription =
      Notifications.addNotificationResponseReceivedListener(handleResponse);

    return () => {
      receivedSubscription.remove();
      responseSubscription.remove();
    };
  }, [queryClient]);
}
