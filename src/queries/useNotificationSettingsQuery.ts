import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { getNotificationSettings, patchNotificationSettings } from '@/apis/notificationSettings';
import { useAuthStore } from '@/stores/useAuthStore';

const NOTIFICATION_SETTINGS_QUERY_KEY = ['users', 'me', 'notification-settings'];

export const useNotificationSettingsQuery = () => {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  return useQuery({
    queryKey: NOTIFICATION_SETTINGS_QUERY_KEY,
    queryFn: getNotificationSettings,
    enabled: isLoggedIn,
    staleTime: 0,
  });
};

// 서버가 돌려준 저장 결과로 화면을 맞추고, 실패하면 최신 설정을 다시 불러옵니다.
export const useUpdateNotificationSettingsMutation = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: patchNotificationSettings,
    retry: false,
    onSuccess: (settings) => queryClient.setQueryData(NOTIFICATION_SETTINGS_QUERY_KEY, settings),
    onError: () => queryClient.invalidateQueries({ queryKey: NOTIFICATION_SETTINGS_QUERY_KEY }),
  });
};
