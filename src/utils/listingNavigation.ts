import { router } from 'expo-router';

// 접수 이후에는 작성 단계가 뒤로가기 기록에 남지 않게 합니다.
export function leaveListingFormFlow(
  destination: '/listing-application/my-applications' | '/listing-application' | '/my',
) {
  router.dismissAll();
  router.replace(destination);
}
