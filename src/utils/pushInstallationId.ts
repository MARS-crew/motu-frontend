import { randomUUID } from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';

import { PUSH_INSTALLATION_ID_KEY } from '@/constants/pushNotification';

// 앱 설치마다 하나의 UUID를 만들어 두고 푸시 기기 등록·해제에 씁니다. 푸시는 휴대폰에서만 씁니다.
export const pushInstallationId = {
  get: async () => {
    const existing = await SecureStore.getItemAsync(PUSH_INSTALLATION_ID_KEY);
    if (existing) return existing;
    return pushInstallationId.renew();
  },
  // 다른 계정이 쓰던 설치 ID라 등록이 거절되면 새 ID로 바꿉니다.
  renew: async () => {
    const id = randomUUID();
    await SecureStore.setItemAsync(PUSH_INSTALLATION_ID_KEY, id);
    return id;
  },
};
