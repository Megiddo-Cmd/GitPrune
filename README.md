# GitPrune
---

# GitPrune — 깃치기

GitPrune은 GitHub 저장소를 검색하고, 비활성 저장소를 검토한 뒤 안전하게 정리하는 개발자 대시보드입니다. “Prune your GitHub. Keep your projects growing.”

## 실행

```bash
pnpm install
pnpm dev
```

초기화된 환경에서는 `npm install && npm run dev`도 사용할 수 있습니다. TypeScript 검사는 `pnpm check`, 프로덕션 빌드는 `pnpm build`입니다.

## 데모 모드

현실적인 mock 저장소로 검색, 정렬, 필터, 페이지 이동, 일괄 선택, 비활성 추천, 보호 관리, 아카이브/삭제 확인, 삭제 문구 확인, 진행 상황과 작업 결과를 체험할 수 있습니다. 데모 작업은 브라우저 내부에서만 시뮬레이션하며 GitHub API 요청을 보내지 않습니다. 따라서 실제 GitHub 작업 성공으로 가장하지 않습니다.

## 실제 GitHub 연결

현재 프리뷰에는 실제 OAuth 자격증명이 연결되어 있지 않습니다. OAuth App의 callback URL·권한 범위, 서버 측 토큰 관리, GitHub 소유권 및 보호 목록의 백엔드 검증과 OAuth 자격증명 등록을 완료해야 실제 계정 작업을 활성화할 수 있습니다. client secret과 access token을 프런트엔드 코드, 채팅 또는 Git 저장소에 넣지 마세요. `repo`/삭제 권한은 private 저장소와 파괴적 기능에 접근할 수 있으므로 승인 전 반드시 권한 설명을 검토해야 합니다.

아카이브는 GitHub에서 되돌릴 수 있지만 삭제는 복구할 수 없습니다. 실제 작업을 활성화할 때는 서버에서 소유권과 보호 저장소를 재검증하고 GitHub 응답을 확인한 뒤에만 성공을 표시해야 합니다.

## 구조

- `client/src/pages/Home.tsx`: 반응형 대시보드와 상호작용
- `client/src/lib/repositories.ts`: 타입 지정 mock 데이터, 비활성 계산과 설명 가능한 추천
- `client/src/index.css`: 디자인 토큰, 컴포넌트와 반응형 스타일
- `server/`: Express/tRPC 기반 서버
- `requirements.md`, `architecture.md`: 제품 요구사항과 아키텍처 기록

기술 스택은 React, TypeScript, Vite, Tailwind CSS v4, Lucide React, Express, tRPC, Drizzle ORM, MySQL입니다.
