import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { refreshSession } from '@/apis/instance';
import { deletePushInstallation, putPushInstallation } from '@/apis/pushInstallation';
import { PUSH_CHANNEL_ID, PUSH_CHANNEL_NAME } from '@/constants/pushNotification';
import { getAuthError } from '@/utils/authError';
import { pushInstallationId } from '@/utils/pushInstallationId';
import { tokenStorage } from '@/utils/tokenStorage';

const isPushPlatform = Platform.OS === 'android' || Platform.OS === 'ios';

const getProjectId = (): string | undefined =>
  Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;

// Android 13+는 채널이 있어야 권한 요청 창이 뜨므로 권한·토큰보다 먼저 만듭니다.
export async function setupPushChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(PUSH_CHANNEL_ID, {
    name: PUSH_CHANNEL_NAME,
    importance: Notifications.AndroidImportance.HIGH,
  });
}

// 권한이 없으면 한 번 요청하고, 거절하면 토큰을 받지 않습니다.
async function getExpoPushToken() {
  const projectId = getProjectId();
  if (!isPushPlatform || !projectId) return null;
  await setupPushChannel();
  let permission = await Notifications.getPermissionsAsync();
  if (!permission.granted && permission.canAskAgain) {
    permission = await Notifications.requestPermissionsAsync();
  }
  if (!permission.granted) return null;
  const { data } = await Notifications.getExpoPushTokenAsync({ projectId });
  return { token: data, projectId };
}

async function putInstallation(
  installationId: string,
  token: string,
  projectId: string,
  latestRefreshToken?: string,
) {
  const refreshToken = latestRefreshToken ?? (await tokenStorage.getRefreshToken());
  if (!refreshToken) return null;
  return putPushInstallation(installationId, {
    expoPushToken: token,
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    projectId,
    refreshToken,
  });
}

async function register() {
  const sessionId = tokenStorage.getSessionId();
  const push = await getExpoPushToken();
  if (!push || sessionId !== tokenStorage.getSessionId()) return;
  const installationId = await pushInstallationId.get();
  try {
    await putInstallation(installationId, push.token, push.projectId);
  } catch (error) {
    if (sessionId !== tokenStorage.getSessionId()) return;
    const code = getAuthError(error)?.code;
    // 토큰 재발급과 겹쳐 세션이 바뀌었으면, 진행 중인 재발급이 끝난 뒤(없으면 새로 발급) 받은
    // 최신 Refresh 토큰으로 본문을 새로 만들어 한 번만 다시 보냅니다.
    if (code === 'PUSH_INVALID_SESSION') {
      const session = await refreshSession();
      if (sessionId !== tokenStorage.getSessionId()) return;
      await putInstallation(installationId, push.token, push.projectId, session.refreshToken);
      return;
    }
    // 이전 계정이 해제하지 못한 설치 ID면 새 설치 ID로 등록합니다.
    if (code === 'PUSH_INSTALLATION_IN_USE') {
      await putInstallation(await pushInstallationId.renew(), push.token, push.projectId);
      return;
    }
    throw error;
  }
}

let registering: { sessionId: number; promise: Promise<void> } | null = null;

// 로그인·세션 복원·토큰 변경 시 호출합니다. 실패해도 로그인 흐름을 막지 않습니다.
// 같은 세션의 중복 호출은 합치고, 계정이 바뀌었으면 진행 중인 등록이 끝난 뒤 새 세션으로 다시 등록합니다.
export function registerPushInstallation() {
  const sessionId = tokenStorage.getSessionId();
  if (registering?.sessionId === sessionId) return registering.promise;
  const previous = registering?.promise ?? Promise.resolve();
  const promise: Promise<void> = previous
    .then(register)
    .catch((error: unknown) => console.warn('푸시 기기 등록에 실패했습니다.', error))
    .finally(() => {
      if (registering?.promise === promise) registering = null;
    });
  registering = { sessionId, promise };
  return promise;
}

// 로그아웃 전에 현재 기기만 해제합니다. 실패해도 서버가 폐기된 세션에는 보내지 않으므로 로그아웃은 계속합니다.
export async function unregisterPushInstallation() {
  if (!isPushPlatform) return;
  try {
    await registering?.promise;
    await deletePushInstallation(await pushInstallationId.get());
  } catch (error) {
    console.warn('푸시 기기 해제에 실패했습니다.', error);
  }
}
