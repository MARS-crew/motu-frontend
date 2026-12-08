import { QueryClient, focusManager } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 1000 * 60,
    },
  },
});

// React Native에는 브라우저 focus 이벤트가 없어, 앱이 다시 화면에 나오면 오래된 데이터와 실패한 요청을 다시 불러오도록 연결합니다.
focusManager.setEventListener((handleFocus) => {
  if (Platform.OS === 'web') return;
  const subscription = AppState.addEventListener('change', (state) =>
    handleFocus(state === 'active'),
  );
  return () => subscription.remove();
});
