import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import {
  ArrowRight, Check, ChevronRight, GitBranch, Github, Leaf, LockKeyhole,
  Scissors, ShieldCheck, Sparkles, X,
} from "lucide-react";
import { startLogin } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import "./LandingPage.css";

type Notice = { title: string; body: string } | null;
type GitHubUser = { id: number; login: string; name: string | null; avatarUrl: string | null };

export default function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [githubUser, setGithubUser] = useState<GitHubUser | null>(null);
  const [notice, setNotice] = useState<Notice>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { headers: { Accept: "application/json" }, cache: "no-store" })
      .then(async response => response.ok ? await response.json() as { user?: GitHubUser | null } : null)
      .then(result => { if (active) setGithubUser(result?.user ?? null); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (isAuthenticated || githubUser) navigate("/dashboard");
  }, [isAuthenticated, githubUser, navigate]);

  const beginGitHubLogin = async () => {
    if (window.self !== window.top) {
      setNotice({
        title: "새 탭에서 로그인해 주세요",
        body: "GitHub의 보안 로그인은 미리보기 안에서 열 수 없습니다. 사이트를 새 탭으로 연 다음 다시 시도해 주세요.",
      });
      return;
    }

    try {
      const response = await fetch("/api/health", {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const health = await response.json().catch(() => null) as { status?: string; githubOAuthConfigured?: boolean } | null;
      if (!response.ok || health?.status !== "ok") throw new Error("OAuth API is unavailable");
      if (health.githubOAuthConfigured === false) {
        setNotice({
          title: "Vercel OAuth 설정이 필요합니다",
          body: "Vercel 프로젝트 Settings → Environment Variables에 APP_URL, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, GITHUB_SESSION_SECRET을 설정해 주세요. GitHub OAuth 앱의 callback URL은 https://gitprune.vercel.app/api/oauth/callback 입니다.",
        });
        return;
      }
      startLogin("github");
    } catch {
      setNotice({
        title: "GitHub 로그인 API를 사용할 수 없습니다",
        body: "Vercel Functions가 포함된 최신 배포가 완료됐는지 확인해 주세요. GitHub OAuth 연결 전에는 설정 안내를 확인하고 데모 화면을 둘러볼 수 있습니다.",
      });
    }
  };

  const openSetupNotice = () => setNotice({
    title: "GitHub OAuth 연결 안내",
    body: "GitHub Settings → Developer settings → OAuth Apps에서 앱을 만든 뒤 Homepage URL은 https://gitprune.vercel.app, Authorization callback URL은 https://gitprune.vercel.app/api/oauth/callback으로 설정하세요. Vercel 프로젝트 Settings → Environment Variables에는 APP_URL=https://gitprune.vercel.app, GITHUB_CLIENT_ID, GITHUB_CLIENT_SECRET, GITHUB_SESSION_SECRET을 Production 범위로 추가하고 재배포하세요. 세션 키는 openssl rand -base64 32로 생성하고 Secret 값은 채팅·코드·저장소에 올리지 마세요. 현재 로그인은 GitHub 프로필 확인(read:user)만 허용하며 저장소 데이터는 데모입니다.",
  });

  return (
    <main className="landing-page">
      <header className="landing-header">
        <a className="landing-brand" href="/" aria-label="GitPrune 홈">
          <span className="landing-brand-mark"><Scissors size={19} strokeWidth={2.1} /></span>
          <span>gitprune</span><small>깃치기</small>
        </a>
        <nav className="landing-nav" aria-label="주요 메뉴">
          <a href="#how-it-works">사용 방법</a>
          <a href="#safety">안전 설계</a>
        </nav>
        <button className="landing-login landing-login-top" onClick={beginGitHubLogin}>
          <Github size={16} /> GitHub 로그인 <ArrowRight size={15} />
        </button>
      </header>

      <section className="landing-hero">
        <div className="landing-hero-copy">
          <div className="landing-eyebrow"><span className="landing-eyebrow-dot" /> 안전하게 검토하고, 내가 결정하는 GitHub 정리</div>
          <h1>오래된 저장소,<br /><em>가볍게 정리할 때.</em></h1>
          <p className="landing-lead">흩어진 프로젝트를 한눈에 살펴보고, 쉬고 있는 저장소를 골라 보세요. GitPrune은 정리 후보만 제안하고, 실제 변경은 항상 직접 확인한 뒤 진행합니다.</p>
          <div className="landing-actions">
            <button className="landing-login landing-login-primary" onClick={beginGitHubLogin}>
              <Github size={17} /> GitHub로 시작하기 <ArrowRight size={16} />
            </button>
            <a className="landing-demo-link" href="/dashboard">데모 둘러보기 <ChevronRight size={15} /></a>
          </div>
          <div className="landing-reassurance"><LockKeyhole size={14} /> 지금은 샘플 데이터로 미리 볼 수 있어요 <span>·</span> GitHub 변경 없음</div>
        </div>

        <div className="landing-visual" aria-label="GitPrune 샘플 대시보드 미리보기">
          <div className="landing-orbit landing-orbit-one" />
          <div className="landing-orbit landing-orbit-two" />
          <div className="landing-leaf-badge"><Leaf size={17} /></div>
          <div className="landing-preview-card">
            <div className="preview-card-top">
              <div className="preview-brand"><span><Scissors size={13} /></span> 정리 추천</div>
              <span className="preview-demo-tag">샘플 화면</span>
            </div>
            <div className="preview-card-title">한동안 쉬고 있는 저장소</div>
            <p className="preview-card-subtitle">후보를 확인하고, 필요한 것만 직접 골라요.</p>
            <div className="preview-count-row"><div><strong>4</strong><span>개 후보</span></div><span className="preview-count-caption"><Sparkles size={13} /> 검토 추천</span></div>
            <div className="preview-repo-list">
              <div className="preview-repo"><span className="preview-repo-icon"><GitBranch size={15} /></span><span className="preview-repo-name"><b>weekend-prototype</b><small>마지막 push · 8개월 전</small></span><span className="preview-status">검토</span></div>
              <div className="preview-repo"><span className="preview-repo-icon"><GitBranch size={15} /></span><span className="preview-repo-name"><b>old-landing-page</b><small>마지막 push · 1년 전</small></span><span className="preview-status">검토</span></div>
              <div className="preview-repo preview-repo-protected"><span className="preview-repo-icon protected"><ShieldCheck size={15} /></span><span className="preview-repo-name"><b>personal-site</b><small>보호 목록에 포함됨</small></span><span className="preview-protected-tag"><LockKeyhole size={11} /> 보호</span></div>
            </div>
            <div className="preview-card-foot"><ShieldCheck size={14} /><span>보호한 저장소는 정리 작업에서 제외돼요</span><Check size={14} /></div>
          </div>
          <div className="landing-stamp"><span>직접 확인</span><b>내가 결정</b></div>
        </div>
      </section>

      <section className="landing-value-strip" aria-label="GitPrune의 약속">
        <div><span className="value-icon green"><Sparkles size={16} /></span><p><b>알기 쉬운 추천</b><small>마지막 활동을 기준으로 후보만 골라요</small></p></div>
        <div><span className="value-icon amber"><ShieldCheck size={16} /></span><p><b>보호 목록 우선</b><small>중요한 저장소를 먼저 지켜요</small></p></div>
        <div><span className="value-icon blue"><Check size={17} /></span><p><b>최종 결정은 나에게</b><small>자동으로 아카이브하거나 삭제하지 않아요</small></p></div>
      </section>

      <section className="landing-how" id="how-it-works">
        <div className="landing-section-intro"><span className="landing-kicker">HOW IT WORKS</span><h2>정리는 간단하게,<br />결정은 신중하게.</h2><p>불필요한 작업은 줄이고, 꼭 필요한 확인은 놓치지 않도록 설계했어요.</p></div>
        <div className="landing-steps">
          <article><span className="step-number">01</span><div className="step-icon"><Github size={18} /></div><h3>저장소 살펴보기</h3><p>GitHub 저장소와 최근 활동을 한곳에서 확인해요.</p></article>
          <article><span className="step-number">02</span><div className="step-icon"><Sparkles size={18} /></div><h3>후보 직접 검토</h3><p>오래된 저장소를 추천받고, 보존할 항목은 보호해요.</p></article>
          <article><span className="step-number">03</span><div className="step-icon"><Scissors size={18} /></div><h3>확인 후 정리</h3><p>아카이브와 삭제는 대상과 범위를 확인한 뒤 실행해요.</p></article>
        </div>
      </section>

      <section className="landing-safety" id="safety">
        <div className="safety-mark"><ShieldCheck size={21} /></div>
        <div><span className="landing-kicker">SAFETY BY DESIGN</span><h2>실수로 지우지 않도록.</h2><p>삭제 전 대상 목록과 확인 문구를 다시 보여드립니다. 데모 화면에서는 실제 GitHub 데이터에 접근하거나 변경하지 않아요.</p></div>
        <a href="/dashboard">안전한 데모 보기 <ArrowRight size={15} /></a>
      </section>

      <footer className="landing-footer"><a className="landing-brand footer-brand" href="/"><span className="landing-brand-mark"><Scissors size={16} /></span><span>gitprune</span><small>깃치기</small></a><span>GitHub 저장소를 안전하게 검토하고 정리하세요.</span><button onClick={openSetupNotice}>OAuth 연결 안내</button></footer>

      {notice && <div className="landing-dialog-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setNotice(null); }}>
        <section className="landing-dialog" role="dialog" aria-modal="true" aria-labelledby="landing-dialog-title">
          <button className="landing-dialog-close" aria-label="닫기" onClick={() => setNotice(null)}><X size={17} /></button>
          <div className="dialog-icon"><Github size={20} /></div>
          <h2 id="landing-dialog-title">{notice.title}</h2>
          <p>{notice.body}</p>
          <div className="dialog-actions"><button className="dialog-secondary" onClick={() => setNotice(null)}>닫기</button><a className="dialog-primary" href="/dashboard">데모 둘러보기 <ArrowRight size={14} /></a></div>
        </section>
      </div>}
    </main>
  );
}
