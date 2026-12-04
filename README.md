# motu-frontend
2026 마스외전 하반기 프로젝트 모투

<br>

## Tech Stack

| 구분 | 사용 기술 |
|------|-----------|
| 프레임워크 | React Native (Expo SDK 57) |
| 언어 | TypeScript |
| 화면 이동 | Expo Router |
| 스타일링 | Tailwind (NativeWind) |
| 클라이언트 상태 관리 | Zustand |
| 서버 상태 관리 | TanStack Query |
| HTTP 요청 | Axios |
| 폼 관리 | React Hook Form |
| 유효성 검증 | Zod |
| 토큰 저장 | expo-secure-store |
| 린트 / 포맷 | ESLint + Prettier |

<br>

## 시작하기

```bash
# 1. 의존성 설치
npm install

# 2. 환경 변수 설정 (.env 는 커밋하지 않습니다)
cp .env.example .env

# 3. 개발 서버 실행
npx expo start
```

- 패키지를 추가할 때는 SDK와 호환되는 버전으로 설치되도록 `npm install` 대신 `npx expo install <package>`를 사용합니다.
- 환경 변수는 `EXPO_PUBLIC_` 접두사로 작성합니다. 이 값은 앱 번들에 포함되므로 비밀키를 넣지 않습니다.

<br>

## 스크립트

| 명령어 | 설명 |
|--------|------|
| `npm start` | 개발 서버 실행 |
| `npm run android` / `ios` / `web` | 플랫폼별 실행 |
| `npm run lint` | ESLint 검사 |
| `npm run typecheck` | 타입 검사 |
| `npm run format` | Prettier 포맷 적용 |
| `npm run format:check` | Prettier 포맷 검사 |

<br>

## 빌드 · 업데이트 배포 (EAS)

```bash
# 앱 빌드 (development: 개발 빌드, preview: 테스트용 APK, production: 스토어 배포)
npx eas-cli@latest build --platform android --profile preview

# JS·화면 수정만 있을 때 앱 재설치 없이 업데이트 배포 (채널과 환경 이름을 같게 맞춥니다)
npx eas-cli@latest update --channel preview --environment preview --message "변경 내용"
```

- 빌드와 업데이트의 환경 변수는 `.env`가 아니라 EAS 프로젝트에 등록된 값(`EXPO_PUBLIC_API_URL`, `GOOGLE_SERVICES_JSON`)을 씁니다. 바꿀 때는 `npx eas-cli@latest env:list <환경>`으로 확인합니다.
- 업데이트는 `runtimeVersion`(`appVersion` 정책, 지금은 `app.json`의 `version` 1.0.0)이 같은 빌드에만 내려갑니다. 네이티브 패키지 추가·`app.json` 네이티브 설정 변경처럼 업데이트로 보낼 수 없는 변경을 하면 `version`을 올리고 새로 빌드합니다.
- 앱은 실행할 때 새 업데이트를 받아 두고 **다음 실행부터** 적용합니다.
- 개발 빌드는 채널과 상관없이 앱의 Extensions 탭에서 업데이트를 골라 열 수 있습니다.

<br>

## 폴더 구조

```
app/                    # Expo Router 라우트 (화면)
  (auth)/               #   로그인/회원가입 그룹
  (tabs)/               #   하단 탭 그룹
  _layout.tsx
src/
  apis/                 # axios 인스턴스, API 요청 함수
  queries/              # TanStack Query 훅 (useXxxQuery, useXxxMutation)
  stores/               # Zustand 스토어
  schemas/              # Zod 스키마
  components/           # 공용 컴포넌트
  hooks/                # 공용 커스텀 훅
  constants/            # 상수
  types/                # 공용 타입
  utils/                # 유틸 함수
assets/                 # 이미지, 폰트
```

- import는 절대경로 `@/`를 사용합니다. → `import { api } from '@/apis/instance';`

<br>

## 컨벤션

### 폰트

Pretendard 폰트(`assets/fonts`)는 `src/hooks/useAppFonts.ts`에서 로드하고, `tailwind.config.js`의 `fontFamily`에 등록합니다.
텍스트와 입력창에는 필요한 굵기의 클래스를 직접 사용합니다.

| 굵기 | NativeWind 클래스 |
|------|-------------------|
| Regular (400) | `font-pretendard` |
| Medium (500) | `font-pretendard-medium` |
| SemiBold (600) | `font-pretendard-semibold` |
| Bold (700) | `font-pretendard-bold` |

```tsx
<Text className="font-pretendard-bold text-xl">MOTU</Text>
```

폰트 클래스에 `font-bold` 등 별도의 굵기 클래스를 함께 사용하지 않습니다.

### 색상

색상 토큰은 `tailwind.config.js`의 `theme.extend.colors`에 등록합니다.
아래 7개 공통 색상을 정의하며, 화면에는 아직 적용하지 않습니다.

| 토큰 | 용도 | 색상 |
|------|------|------|
| `motu-black` | 메인 블랙 | `#2E3138` |
| `motu-red` | 레드 | `#F04452` |
| `motu-blue` | 블루 | `#2175F3` |
| `motu-grey` | 중간 그레이 | `#8B8E96` |
| `motu-grey-light` | 연한 그레이 | `#BEBFC1` |
| `motu-grey-lighter` | 완전 연한 그레이 | `#EAEAEB` |
| `motu-green` | 그린 | `#0E9F6E` |

```tsx
<View className="bg-motu-grey-lighter">
  <Text className="text-motu-black">MOTU</Text>
</View>
```

배경은 `bg-`, 텍스트는 `text-`, 테두리는 `border-` 접두사로 사용합니다.
예: `bg-motu-blue`, `text-motu-red`, `border-motu-grey-light`.

### 코드 및 Git

Git 컨벤션과 코드 컨벤션은 Notion에서 관리합니다.

- [motu 컨벤션 (Notion)](https://app.notion.com/p/motu_convention-94dd69e1aaa683b29e4d81416531c97d)
