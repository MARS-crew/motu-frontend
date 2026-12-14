import { Tabs } from 'expo-router';

import { useAuthStore } from '@/stores/useAuthStore';
import { BottomTabBar } from '@/components/BottomTabBar';

// 비회원도 홈·마켓을 볼 수 있습니다. 회원 전용 탭(포트폴리오·거래내역·마이)은 각 화면에서 로그인 안내를 보여 줍니다. (USR-AUTH-00)
export default function TabsLayout() {
  const isLoggedIn = useAuthStore((state) => state.isLoggedIn);
  return (
    <Tabs
      tabBar={(props) =>
        props.state.routes[props.state.index].name === 'asset-management' ? null : (
          <BottomTabBar {...props} />
        )
      }
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" options={{ title: '홈' }} />
      <Tabs.Screen name="market" options={{ title: '마켓' }} />
      <Tabs.Screen name="portfolio" options={{ title: '포트폴리오' }} />
      <Tabs.Screen name="transactions" options={{ title: '거래내역' }} />
      <Tabs.Protected guard={isLoggedIn}>
        <Tabs.Screen name="asset-management" options={{ href: null }} />
      </Tabs.Protected>
      <Tabs.Screen name="my" options={{ title: '마이' }} />
    </Tabs>
  );
}
