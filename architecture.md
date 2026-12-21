# GitPrune 아키텍처 및 디자인

## 스타일 방향
검토 완료된 스타일: (1) Linear에서 영감을 얻은 작업 중심 대시보드 0.06, (2) GitHub Desktop 풍의 친근한 개발 도구 0.07, (3) 인쇄 편집물 같은 목록 관리 화면 0.04. 선택: Linear와 GitHub Desktop의 절제된 조합.

**디자인 무브먼트:** 현대적인 개발자 운영 도구. **원칙:** 정보 밀도는 높되 행간과 그룹 구분으로 읽기 쉽게, 위험 작업은 색상보다 명시적 문구와 단계로 구분, 작은 초록색 포인트로 정리/보호 상태 전달, 데스크톱 우선이면서 모바일에서 자연스럽게 축약. **색상:** 따뜻한 오프화이트와 먹색 기반, 차분한 에메랄드 강조, 위험 동작에만 선명한 적색. **레이아웃:** 왼쪽 고정 내비게이션과 넓은 중앙 작업 공간, 상단 인사/계정 문맥, 통계 카드와 저장소 테이블. **시그니처:** 가위 모양 가지치기 심볼, 보호 방패 배지, 선택 시 하단 고정 작업 바. **상호작용:** 빠른 필터·선택과 낮은 마찰; 삭제만 두 단계 확인과 DELETE 문구 입력을 사용한다. **애니메이션:** 짧은 상태 전환, 테이블 행 hover, 진행 표시 전환만 사용하고 장식적 모션은 억제한다. **타입:** 시스템 산세리프, 조밀한 메타데이터와 명료한 제목 계층. **브랜드:** GitHub를 깔끔하게 유지하려는 개발자를 위한 안전 우선 저장소 정리 도구; 신중하고 명료하며 실용적. **말투:** 직접적이고 안심시키는 문장. 예: “오래된 저장소를 검토해 보세요.” “삭제는 되돌릴 수 없습니다. 대상을 다시 확인하세요.” **로고:** 가지치기 가위와 Git 분기선을 결합한 선형 심볼. **브랜드 색:** 짙은 에메랄드.

## 기술 아키텍처
초기화된 React 19 + TypeScript + Vite + Tailwind CSS v4 + Lucide React + Express/tRPC/Drizzle 구조를 유지한다. 프런트엔드는 `dist/public`에 정적 배포된다. 기존 Manus/Express 개발 서버는 유지하고, Vercel 배포에는 루트 `api/`의 Node.js Functions를 함께 포함한다.

Vercel GitHub OAuth 흐름은 `GET /api/oauth/start`에서 고엔트로피 일회성 state를 HttpOnly 쿠키로 결합하고, `GET /api/oauth/callback`에서 state를 비교한 뒤 authorization code를 GitHub에 교환한다. GitHub 프로필 조회에는 `read:user`만 요청하며 access token은 프로필 응답을 받는 동안만 사용하고 보존하지 않는다. 사용자 프로필만 AES-256-GCM으로 암호화한 7일 세션 쿠키에 저장한다. 세션 암호화 키와 OAuth 앱 비밀값은 Vercel server-only 환경변수로 관리한다.

공개 루트(`/`)는 로그인 전 제품 소개 랜딩이다. 랜딩은 `/api/health`에서 OAuth 설정 준비를 확인하고, 로그인 후 `/api/auth/me`에서 세션을 확인한다. `/dashboard`는 사용자가 GitHub 로그인을 했더라도 현재 샘플 데이터만 제공하며 실제 저장소 동기화·변경 API는 포함하지 않는다.

## 주요 모듈
- `client/src/pages/LandingPage.tsx`: 공개 랜딩, OAuth 상태 및 설정 안내
- `client/src/pages/Home.tsx`: 샘플 저장소 대시보드와 인증 상태 표시
- `client/src/lib/repositories.ts`: mock dataset과 추천 도메인 로직
- `api/health.ts`, `api/oauth/*`, `api/auth/*`: Vercel Functions
- `serverless/githubOAuth.ts`: OAuth 설정·state·쿠키·AES-GCM 세션 공통 로직
- `server/_core/index.ts`, `server/_core/oauth.ts`: 기존 Express/tRPC 및 Manus 인증 서버
- `client/public/manus-routes.json`: 공개 경로 manifest
