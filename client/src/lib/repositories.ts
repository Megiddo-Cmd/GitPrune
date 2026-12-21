export type Repository = {
  id: number;
  name: string;
  description: string;
  visibility: "Public" | "Private";
  updatedAt: string;
  pushedAt: string | null;
  createdAt: string;
  stars: number;
  forks: number;
  archived: boolean;
  protected: boolean;
  language: string;
};

const ago = (days: number) => new Date(Date.now() - days * 86400000).toISOString();

export const demoRepositories: Repository[] = [
  { id: 1, name: "portfolio-2024", description: "개인 포트폴리오 웹사이트 리뉴얼 실험", visibility: "Public", updatedAt: ago(4), pushedAt: ago(4), createdAt: ago(420), stars: 18, forks: 3, archived: false, protected: true, language: "TypeScript" },
  { id: 2, name: "weather-widget", description: "날씨 위젯 프로토타입 · OpenWeather API", visibility: "Public", updatedAt: ago(214), pushedAt: ago(219), createdAt: ago(390), stars: 0, forks: 0, archived: false, protected: false, language: "JavaScript" },
  { id: 3, name: "design-system", description: "프로덕션 UI 컴포넌트와 디자인 토큰", visibility: "Private", updatedAt: ago(2), pushedAt: ago(2), createdAt: ago(690), stars: 42, forks: 8, archived: false, protected: true, language: "TypeScript" },
  { id: 4, name: "old-landing-page", description: "2023년 캠페인 랜딩 페이지", visibility: "Public", updatedAt: ago(482), pushedAt: ago(516), createdAt: ago(780), stars: 1, forks: 0, archived: false, protected: false, language: "HTML" },
  { id: 5, name: "cli-playground", description: "CLI 프레임워크 비교를 위한 실험", visibility: "Private", updatedAt: ago(96), pushedAt: ago(105), createdAt: ago(224), stars: 0, forks: 0, archived: false, protected: false, language: "Go" },
  { id: 6, name: "api-client", description: "타입 안전한 REST API 클라이언트 라이브러리", visibility: "Public", updatedAt: ago(11), pushedAt: ago(11), createdAt: ago(510), stars: 126, forks: 19, archived: false, protected: true, language: "TypeScript" },
  { id: 7, name: "todo-app-v1", description: "첫 번째 React 학습 프로젝트", visibility: "Public", updatedAt: ago(372), pushedAt: ago(404), createdAt: ago(890), stars: 2, forks: 1, archived: false, protected: false, language: "JavaScript" },
  { id: 8, name: "ml-notebooks", description: "추천 모델 학습 및 실험 노트북", visibility: "Private", updatedAt: ago(45), pushedAt: ago(47), createdAt: ago(260), stars: 0, forks: 0, archived: false, protected: false, language: "Jupyter Notebook" },
  { id: 9, name: "starter-kit", description: "새 프로젝트용 설정 템플릿 모음", visibility: "Public", updatedAt: ago(17), pushedAt: ago(17), createdAt: ago(350), stars: 76, forks: 12, archived: false, protected: false, language: "TypeScript" },
  { id: 10, name: "hackathon-2023", description: "교내 해커톤 팀 프로젝트", visibility: "Private", updatedAt: ago(632), pushedAt: ago(645), createdAt: ago(1120), stars: 0, forks: 0, archived: false, protected: false, language: "Python" },
  { id: 11, name: "blog-engine", description: "마크다운 기반 개인 블로그 엔진", visibility: "Public", updatedAt: ago(28), pushedAt: ago(31), createdAt: ago(590), stars: 34, forks: 5, archived: false, protected: false, language: "Rust" },
  { id: 12, name: "legacy-auth", description: "이전 인증 모듈 (v2 마이그레이션 완료)", visibility: "Private", updatedAt: ago(310), pushedAt: ago(342), createdAt: ago(970), stars: 0, forks: 0, archived: true, protected: false, language: "TypeScript" },
  { id: 13, name: "css-experiments", description: "CSS 애니메이션과 레이아웃 실험 기록", visibility: "Public", updatedAt: ago(188), pushedAt: ago(188), createdAt: ago(440), stars: 3, forks: 1, archived: false, protected: false, language: "CSS" },
  { id: 14, name: "payment-service", description: "결제 webhook 및 구독 상태 처리", visibility: "Private", updatedAt: ago(1), pushedAt: ago(1), createdAt: ago(720), stars: 0, forks: 0, archived: false, protected: true, language: "Go" },
  { id: 15, name: "recipe-finder", description: "식재료 기반 레시피 검색 MVP", visibility: "Public", updatedAt: ago(148), pushedAt: ago(173), createdAt: ago(320), stars: 7, forks: 2, archived: false, protected: false, language: "JavaScript" },
  { id: 16, name: "terraform-lab", description: "클라우드 인프라 학습용 구성", visibility: "Private", updatedAt: ago(91), pushedAt: ago(92), createdAt: ago(195), stars: 0, forks: 0, archived: false, protected: false, language: "HCL" },
  { id: 17, name: "mobile-prototype", description: "모바일 앱 인터랙션 프로토타입", visibility: "Public", updatedAt: ago(277), pushedAt: ago(303), createdAt: ago(660), stars: 4, forks: 0, archived: false, protected: false, language: "Dart" },
  { id: 18, name: "docs", description: "팀 온보딩 및 서비스 문서", visibility: "Public", updatedAt: ago(8), pushedAt: ago(8), createdAt: ago(530), stars: 11, forks: 3, archived: false, protected: true, language: "Markdown" },
  { id: 19, name: "temp-scraper", description: "가격 비교 데이터 수집 스크립트", visibility: "Private", updatedAt: ago(194), pushedAt: ago(201), createdAt: ago(300), stars: 0, forks: 0, archived: false, protected: false, language: "Python" },
  { id: 20, name: "open-source-contrib", description: "오픈소스 이슈 분석 도구", visibility: "Public", updatedAt: ago(63), pushedAt: ago(69), createdAt: ago(150), stars: 23, forks: 6, archived: false, protected: false, language: "TypeScript" },
  { id: 21, name: "launch-assets", description: "출시 캠페인 이미지·카피 리소스", visibility: "Private", updatedAt: ago(840), pushedAt: null, createdAt: ago(1180), stars: 0, forks: 0, archived: true, protected: false, language: "—" },
  { id: 22, name: "component-lab", description: "접근성 테스트용 컴포넌트 샌드박스", visibility: "Public", updatedAt: ago(126), pushedAt: ago(132), createdAt: ago(370), stars: 0, forks: 0, archived: false, protected: false, language: "Vue" },
];

export function inactivityDays(repo: Repository) {
  const date = repo.pushedAt ?? repo.updatedAt;
  return Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
}

export function cleanupReason(repo: Repository, threshold: number) {
  if (repo.archived) return "이미 아카이브되어 있어요.";
  const age = inactivityDays(repo);
  if (age < threshold) return "아직 정리 기준에 해당하지 않아요.";
  const signals = [`${age}일 동안 push 없음`];
  if (repo.stars === 0) signals.push("별 없음");
  if (repo.forks === 0) signals.push("포크 없음");
  return signals.join(" · ");
}

export function isCleanupCandidate(repo: Repository, threshold: number) {
  return !repo.archived && !repo.protected && inactivityDays(repo) >= threshold;
}
