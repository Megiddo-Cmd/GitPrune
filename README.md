# GitPrune — 깃치기

GitPrune은 GitHub 저장소를 검색하고, 비활성 저장소를 검토한 뒤 안전하게 정리하는 개발자 대시보드입니다. “Prune your GitHub. Keep your projects growing.”

## 실행

```bash
pnpm install
pnpm dev
```

TypeScript 검사는 `pnpm check`, 테스트는 `pnpm test`, 프로덕션 빌드는 `pnpm build`입니다.

## 데모 모드

현실적인 샘플 저장소로 검색, 정렬, 필터, 페이지 이동, 일괄 선택, 비활성 추천, 보호 관리, 아카이브/삭제 확인, 진행 상황과 결과를 체험할 수 있습니다. 데모 작업은 브라우저 내부에서만 시뮬레이션하며 GitHub API 요청을 보내지 않습니다. 로그인 후에도 저장소 목록은 샘플 데이터입니다.

로그인 전 소개 화면은 `/`, 샘플 대시보드는 `/dashboard`입니다. 데모에는 실제 GitHub 저장소 데이터가 사용되지 않습니다.

## Vercel에서 GitHub 로그인 설정

GitHub OAuth 서버 함수는 저장소에 포함되어 있습니다. 공개 운영 주소에 배포된 뒤 아래 값을 설정하면 사용할 수 있습니다.

1. GitHub **Settings → Developer settings → OAuth Apps → New OAuth App**에서 OAuth 앱을 만듭니다. Homepage URL은 `https://gitprune.vercel.app`, Authorization callback URL은 `https://gitprune.vercel.app/api/oauth/callback`으로 지정합니다.
2. Vercel의 `gitprune` 프로젝트 **Settings → Environment Variables**에서 Production에 다음 변수를 추가합니다.

   | 변수 | 값 |
   | --- | --- |
   | `APP_URL` | `https://gitprune.vercel.app` |
   | `GITHUB_CLIENT_ID` | GitHub OAuth 앱의 Client ID |
   | `GITHUB_CLIENT_SECRET` | GitHub OAuth 앱의 Client Secret |
   | `GITHUB_SESSION_SECRET` | `openssl rand -base64 32`로 생성한 임의 문자열 |

3. 저장 후 Vercel에서 Production을 재배포합니다. `/api/health` 응답의 `githubOAuthConfigured` 값이 `true`이면 설정이 준비된 상태입니다.

비밀값에는 `VITE_` 접두사를 붙이지 말고, 채팅·코드·GitHub 저장소에 넣지 마세요. `.env.example`은 변수명만 담은 빈 예시입니다. 사용자 정의 도메인을 사용한다면 `APP_URL`과 GitHub OAuth 앱의 Homepage/Callback 주소를 모두 같은 도메인으로 바꾼 뒤 재배포해야 합니다.

### 로그인 범위와 현재 한계

로그인은 GitHub 프로필 확인을 위한 `read:user` 범위만 요청합니다. OAuth access token은 GitHub 프로필을 조회하는 동안에만 메모리에서 사용하고 저장하지 않습니다. 로그인 세션에는 프로필 정보만 AES-256-GCM으로 암호화해 7일 만료의 `HttpOnly; Secure; SameSite=Lax` 쿠키에 담습니다. `GET /api/auth/me`가 세션을 확인하고 `POST /api/auth/logout`이 쿠키를 폐기합니다.

현재 로그인은 계정 식별만 합니다. 저장소 목록 조회, 아카이브 및 삭제 API는 아직 연결되지 않았으며, 대시보드의 저장소 데이터와 작업 결과는 계속 데모입니다. 저장소 작업을 추가할 때는 더 세분화된 권한을 제공하는 GitHub App을 우선 검토하고, 필요한 권한과 파괴적 작업 범위를 별도로 설계해야 합니다.

## API 함수

- `GET /api/health`: 상태 및 OAuth 설정 준비 여부
- `GET /api/oauth/start?provider=github`: state 쿠키를 설정하고 GitHub로 이동
- `GET /api/oauth/callback`: state를 검증하고 code를 교환해 세션 발급
- `GET /api/auth/me`: 현재 로그인 프로필
- `POST /api/auth/logout`: 현재 브라우저 세션 로그아웃

## 구조

- `client/src/pages/LandingPage.tsx`: 로그인 전 공개 랜딩과 OAuth 설정 안내
- `client/src/pages/Home.tsx`: 저장소 정리 데모 대시보드
- `client/src/lib/repositories.ts`: 타입 지정 mock 데이터, 비활성 계산과 설명 가능한 추천
- `api/`: Vercel Functions OAuth 및 인증 경로
- `serverless/githubOAuth.ts`: state, 암호화 세션, cookie 및 설정 검증
- `server/`: 기존 Express/tRPC 서버
- `requirements.md`, `architecture.md`: 제품 요구사항과 아키텍처 기록

기술 스택은 React, TypeScript, Vite, Tailwind CSS v4, Lucide React, Express, tRPC, Drizzle ORM, MySQL입니다.
