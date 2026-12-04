import type { ConfigContext, ExpoConfig } from 'expo/config';

// 기본 설정은 app.json에 두고, 공개 레포에 올리지 않는 파일 경로만 여기서 넣습니다.
// EAS 빌드에서는 파일 환경변수 GOOGLE_SERVICES_JSON(서버에 저장된 파일 경로)을, 로컬에서는 루트의 google-services.json을 씁니다.
export default ({ config }: ConfigContext): ExpoConfig => ({
  ...config,
  name: config.name ?? 'motu',
  slug: config.slug ?? 'motu-frontend',
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
});
