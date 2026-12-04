import { usePushNotifications } from '@/hooks/usePushNotifications';

// 화면을 그리지 않고 푸시 등록·수신·탭 처리만 맡습니다.
export function PushNotificationObserver() {
  usePushNotifications();
  return null;
}
