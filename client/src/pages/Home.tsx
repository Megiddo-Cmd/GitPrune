import { useEffect, useMemo, useState } from "react";
import {
  Archive, ArrowDownUp, ArrowRight, BadgeCheck, Bell, BookOpen, Check, CheckCircle2,
  ChevronDown, CircleHelp, Clock3, Code2, Command, ExternalLink, Eye, FileCode2,
  Filter, GitFork, Github, Grid2X2, HardDrive, Leaf, ListFilter, LockKeyhole,
  MoreHorizontal, Moon, Search, Settings2, Shield, ShieldCheck, SlidersHorizontal,
  Sparkles, Star, Sun, Trash2, X, Zap,
} from "lucide-react";
import { toast } from "sonner";
import { startLogin } from "@/const";
import { cleanupReason, demoRepositories, inactivityDays, isCleanupCandidate, type Repository } from "@/lib/repositories";

type Action = "archive" | "delete" | "unarchive";
type View = "all" | "recommended" | "protected" | "archived";
type GitHubUser = { id: number; login: string; name: string | null; avatarUrl: string | null };
const fmtDate = (iso: string | null) => iso ? new Intl.DateTimeFormat("ko-KR", { month: "short", day: "numeric", year: "numeric" }).format(new Date(iso)) : "—";
const relative = (date: string | null) => {
  if (!date) return "한 번도 push하지 않음";
  const d = Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
  if (d < 1) return "오늘"; if (d < 30) return `${d}일 전`; if (d < 365) return `${Math.floor(d / 30)}개월 전`; return `${Math.floor(d / 365)}년 전`;
};
const langColors: Record<string, string> = { TypeScript: "#3178c6", JavaScript: "#f1e05a", Python: "#3572a5", Go: "#00add8", Rust: "#dea584", CSS: "#663399", HTML: "#e34c26", Vue: "#41b883", Dart: "#00b4ab", HCL: "#844fba", "Jupyter Notebook": "#da5b0b", Markdown: "#87909e", "—": "#87909e" };

export default function Home() {
  const [repos, setRepos] = useState<Repository[]>(() => {
    try {
      const raw = localStorage.getItem("gitprune-protected");
      if (raw) {
        const ids = new Set<number>(JSON.parse(raw));
        return demoRepositories.map(repo => ({ ...repo, protected: ids.has(repo.id) }));
      }
    } catch { /* use the bundled demo state */ }
    return demoRepositories;
  });
  useEffect(() => {
    localStorage.setItem("gitprune-protected", JSON.stringify(repos.filter(r => r.protected).map(r => r.id)));
  }, [repos]);
  const [selected, setSelected] = useState<number[]>([]);
  const [threshold, setThreshold] = useState(90);
  const [view, setView] = useState<View>("all");
  const [query, setQuery] = useState("");
  const [visibility, setVisibility] = useState("All visibility");
  const [activity, setActivity] = useState("All activity");
  const [sort, setSort] = useState("updated");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const [action, setAction] = useState<Action | null>(null);
  const [deleteText, setDeleteText] = useState("");
  const [working, setWorking] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<{ name: string; ok: boolean }[] | null>(null);
  const [settings, setSettings] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("gitprune-theme") === "dark");
  const [tab, setTab] = useState("overview");
  const [githubUser, setGithubUser] = useState<GitHubUser | null>(null);
  const connected = Boolean(githubUser);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/me", { headers: { Accept: "application/json" }, cache: "no-store" })
      .then(async response => response.ok ? await response.json() as { user?: GitHubUser | null } : null)
      .then(result => { if (active) setGithubUser(result?.user ?? null); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  const connectGitHub = async () => {
    try {
      const response = await fetch("/api/health", { headers: { Accept: "application/json" }, cache: "no-store" });
      const health = await response.json().catch(() => null) as { status?: string; githubOAuthConfigured?: boolean } | null;
      if (!response.ok || health?.status !== "ok") throw new Error("OAuth API unavailable");
      if (health.githubOAuthConfigured === false) {
        toast.error("Vercel OAuth 환경변수 설정이 필요해요.", { description: "설정 → OAuth 연결 안내에서 callback URL과 변수명을 확인하세요." });
        return;
      }
      startLogin("github");
    } catch {
      toast.error("GitHub 로그인 API에 연결할 수 없어요.", { description: "최신 Vercel 배포가 완료됐는지 확인해 주세요." });
    }
  };

  const disconnectGitHub = async () => {
    try {
      const response = await fetch("/api/auth/logout", { method: "POST", headers: { Accept: "application/json" } });
      if (!response.ok) throw new Error("Logout failed");
      setGithubUser(null);
      toast.success("GitHub 로그아웃 완료");
    } catch {
      toast.error("로그아웃을 완료하지 못했어요. 다시 시도해 주세요.");
    }
  };

  const eligible = selected.map(id => repos.find(r => r.id === id)!).filter(Boolean);
  const actionable = eligible.filter(r => !r.protected && (action !== "archive" || !r.archived) && (action !== "unarchive" || r.archived));
  const candidates = repos.filter(r => isCleanupCandidate(r, threshold));
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return repos.filter(r => {
      if (view === "recommended" && !isCleanupCandidate(r, threshold)) return false;
      if (view === "protected" && !r.protected) return false;
      if (view === "archived" && !r.archived) return false;
      if (q && !`${r.name} ${r.description} ${r.language}`.toLowerCase().includes(q)) return false;
      if (visibility === "Public" && r.visibility !== "Public") return false;
      if (visibility === "Private" && r.visibility !== "Private") return false;
      if (activity === "Active" && (r.archived || inactivityDays(r) >= threshold)) return false;
      if (activity === "Inactive" && (r.archived || inactivityDays(r) < threshold)) return false;
      return true;
    }).sort((a, b) => {
      let n = sort === "name" ? a.name.localeCompare(b.name) : sort === "stars" ? a.stars - b.stars : sort === "created" ? new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime() : new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime();
      return sortAsc ? n : -n;
    });
  }, [repos, view, threshold, query, visibility, activity, sort, sortAsc]);
  const perPage = 8;
  const rows = filtered.slice((page - 1) * perPage, page * perPage);
  const pages = Math.max(1, Math.ceil(filtered.length / perPage));
  const activeCount = repos.filter(r => !r.archived && inactivityDays(r) < threshold).length;
  const inactiveCount = repos.filter(r => !r.archived && inactivityDays(r) >= threshold).length;
  const archivedCount = repos.filter(r => r.archived).length;
  const safeSelection = selected.filter(id => repos.some(r => r.id === id && !r.protected));

  const changeView = (v: View) => { setView(v); setPage(1); setSelected([]); setTab(v === "all" ? "overview" : v); };
  const toggleSelect = (id: number) => setSelected(s => s.includes(id) ? s.filter(x => x !== id) : [...s, id]);
  const selectVisible = () => {
    const ids = rows.filter(r => !r.protected).map(r => r.id);
    const allSelected = ids.length > 0 && ids.every(id => selected.includes(id));
    setSelected(s => allSelected ? s.filter(id => !ids.includes(id)) : [...new Set([...s, ...ids])]);
  };
  const selectCandidates = () => { setSelected(candidates.map(r => r.id)); toast.success(`${candidates.length}개 정리 후보를 선택했어요`, { description: "보호된 저장소는 선택에서 제외됐습니다." }); };
  const startAction = (kind: Action) => { setAction(kind); setDeleteText(""); setResults(null); setProgress(0); };
  const execute = () => {
    if (!action || working) return;
    const targets = eligible.filter(r => !r.protected && (action !== "archive" || !r.archived) && (action !== "unarchive" || r.archived));
    if (!targets.length) return;
    setWorking(true); setProgress(0);
    const outcomes: { name: string; ok: boolean }[] = [];
    let i = 0;
    const runNext = () => {
      if (i >= targets.length) {
        setWorking(false); setResults(outcomes);
        const succeeded = outcomes.filter(x => x.ok).length;
        if (succeeded) {
          const ids = targets.filter(t => outcomes.find(o => o.name === t.name)?.ok).map(t => t.id);
          setRepos(prev => prev.map(r => ids.includes(r.id) ? action === "delete" ? r : { ...r, archived: action === "archive" } : r).filter(r => action === "delete" ? !ids.includes(r.id) : true));
          setSelected(prev => prev.filter(id => !ids.includes(id)));
        }
        return;
      }
      const repo = targets[i];
      // Demo mode only: no network request is ever sent to GitHub.
      window.setTimeout(() => {
        outcomes.push({ name: repo.name, ok: true });
        i += 1; setProgress(i); runNext();
      }, 450);
    };
    runNext();
  };
  const toggleProtection = (id: number) => {
    setRepos(rs => rs.map(r => r.id === id ? { ...r, protected: !r.protected } : r));
    const repo = repos.find(r => r.id === id);
    if (repo) toast.success(repo.protected ? `${repo.name} 보호를 해제했어요` : `${repo.name}을(를) 보호했어요`);
    setSelected(s => s.filter(x => x !== id));
  };
  const toggleTheme = () => { setDark(d => { localStorage.setItem("gitprune-theme", d ? "light" : "dark"); return !d; }); };
  const tabLabel = action === "archive" ? "아카이브" : action === "unarchive" ? "아카이브 해제" : "영구 삭제";

  return <div className={`app-shell ${dark ? "theme-dark" : ""}`}>
    <aside className="sidebar">
      <div className="brand-row"><div className="brand-mark"><ScissorsMark /></div><span className="brand-name">gitprune</span><button className="icon-btn sidebar-collapse" aria-label="메뉴 접기"><Command size={15}/></button></div>
      <div className="workspace-picker"><div className="workspace-avatar">J</div><div className="workspace-copy"><b>준호의 워크스페이스</b><small>개인 계정</small></div><ChevronDown size={15} className="muted"/></div>
      <div className="nav-caption">WORKSPACE</div>
      <nav className="side-nav">
        <button className={`nav-item ${view === "all" ? "active" : ""}`} onClick={() => changeView("all")}><Grid2X2 size={17}/>저장소 <span className="nav-count">{repos.length}</span></button>
        <button className={`nav-item ${view === "recommended" ? "active" : ""}`} onClick={() => changeView("recommended")}><Sparkles size={17}/>정리 추천 <span className="nav-count highlight-count">{candidates.length}</span></button>
        <button className={`nav-item ${view === "protected" ? "active" : ""}`} onClick={() => changeView("protected")}><Shield size={17}/>보호 목록 <span className="nav-count">{repos.filter(r => r.protected).length}</span></button>
        <button className={`nav-item ${view === "archived" ? "active" : ""}`} onClick={() => changeView("archived")}><Archive size={17}/>아카이브됨 <span className="nav-count">{archivedCount}</span></button>
      </nav>
      <div className="sidebar-bottom"><div className="nav-caption">PREFERENCES</div><button className="nav-item" onClick={() => setSettings(true)}><Settings2 size={17}/>설정</button><button className="nav-item" onClick={() => toast("도움말은 준비 중이에요.")}><CircleHelp size={17}/>도움말</button>
        <div className="sidebar-profile"><div className="profile-avatar">{githubUser?.login.slice(0, 1).toUpperCase() ?? "J"}</div><div className="workspace-copy"><b>{githubUser?.name ?? (githubUser ? `@${githubUser.login}` : "임준호")}</b><small>{githubUser ? "GitHub 프로필 확인됨 · 데모" : "무료 플랜 · 데모"}</small></div><MoreHorizontal size={17} className="muted"/></div>
      </div>
    </aside>

    <main className="main-area">
      <header className="topbar"><div className="breadcrumbs"><span>워크스페이스</span><span className="crumb-slash">/</span><strong>{view === "all" ? "저장소" : view === "recommended" ? "정리 추천" : view === "protected" ? "보호 목록" : "아카이브됨"}</strong></div><div className="top-actions"><div className="demo-pill"><span className="demo-dot"/>데모 모드</div><button className="icon-btn" aria-label="알림" onClick={() => toast("새로운 알림이 없어요.")}><Bell size={17}/></button><button className="icon-btn" aria-label="테마 전환" onClick={toggleTheme}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button><button className="avatar-button" onClick={() => setSettings(true)}>{githubUser?.login.slice(0, 1).toUpperCase() ?? "J"}</button></div></header>
      <div className="content-wrap">
        <div className="welcome-row"><div><div className="eyebrow"><span className="eyebrow-dot"/> MONDAY, DECEMBER 21</div><h1>저장소를 가볍게 정리해요<span className="heading-period">.</span></h1><p className="subtitle">오래된 프로젝트를 살펴보고, 다음에 집중할 공간을 만들어 보세요.</p></div><button className="outline-button connect-button" onClick={() => githubUser ? toast("GitHub 프로필 로그인 완료", { description: "저장소 목록과 작업은 아직 샘플 데이터로 표시됩니다." }) : void connectGitHub()}><Github size={16}/>{connected ? `@${githubUser?.login} 연결됨` : "GitHub 로그인"}<ArrowRight size={15}/></button></div>
        <section className="stats-grid">
          <StatCard icon={<HardDrive size={16}/>} label="전체 저장소" value={repos.length} detail="계정에 있는 저장소" tone="neutral"/>
          <StatCard icon={<Zap size={16}/>} label="활성 저장소" value={activeCount} detail={`최근 ${threshold}일 이내 활동`} tone="green"/>
          <StatCard icon={<Clock3 size={16}/>} label="비활성 저장소" value={inactiveCount} detail={`${threshold}일 이상 활동 없음`} tone="amber"/>
          <StatCard icon={<Archive size={16}/>} label="아카이브됨" value={archivedCount} detail="필요할 때 다시 복구 가능" tone="blue"/>
        </section>
        <section className="cleanup-banner"><div className="banner-icon"><Leaf size={20}/></div><div className="banner-copy"><div className="banner-title">정리할 저장소가 {candidates.length}개 있어요 <span className="banner-tag">검토 필요</span></div><p>마지막 push와 별·포크 수를 기준으로 찾았어요. 추천은 참고용이며 자동으로 변경되지 않아요.</p></div><button className="banner-button" onClick={() => { changeView("recommended"); }}>후보 검토하기 <ArrowRight size={15}/></button><div className="banner-plant">✳</div></section>
        <section className="repository-section">
          <div className="section-heading"><div><div className="section-title-row"><h2>{view === "all" ? "내 저장소" : view === "recommended" ? "정리 추천" : view === "protected" ? "보호 중인 저장소" : "아카이브 저장소"}</h2><span className="total-chip">{filtered.length}</span></div><p>{view === "recommended" ? `${threshold}일 이상 활동이 없는 저장소예요. 하나씩 확인해 주세요.` : "정리할 프로젝트를 선택하거나 보호 상태를 관리하세요."}</p></div><div className="section-actions"><button className="quiet-button" onClick={selectCandidates}><Sparkles size={14}/>추천 후보 선택</button><button className="icon-button-outline" aria-label="필터" onClick={() => document.getElementById("repo-search")?.focus()}><SlidersHorizontal size={15}/></button></div></div>
          <div className="repo-toolbar"><div className="view-tabs"><button className={view === "all" ? "selected" : ""} onClick={() => changeView("all")}>모두 <span>{repos.length}</span></button><button className={view === "recommended" ? "selected" : ""} onClick={() => changeView("recommended")}>비활성 <span>{inactiveCount}</span></button><button className={view === "archived" ? "selected" : ""} onClick={() => changeView("archived")}>아카이브됨 <span>{archivedCount}</span></button></div><div className="toolbar-controls"><select aria-label="저장소 정렬" className="filter-select sort-select" value={sort} onChange={e => { setSort(e.target.value); setSortAsc(e.target.value === "name"); setPage(1); }}><option value="updated">정렬: 업데이트</option><option value="name">정렬: 이름</option><option value="stars">정렬: 별</option><option value="created">정렬: 생성일</option></select><label className="search-box"><Search size={15}/><input id="repo-search" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} placeholder="저장소 검색..."/><kbd>/</kbd></label><select className="filter-select" value={visibility} onChange={e => { setVisibility(e.target.value); setPage(1); }}><option>All visibility</option><option>Public</option><option>Private</option></select><select className="filter-select activity-select" value={activity} onChange={e => { setActivity(e.target.value); setPage(1); }}><option>All activity</option><option>Active</option><option>Inactive</option></select></div></div>
          <div className="table-wrap"><table><thead><tr><th className="check-col"><input aria-label="현재 페이지 모두 선택" type="checkbox" checked={rows.filter(r => !r.protected).length > 0 && rows.filter(r => !r.protected).every(r => selected.includes(r.id))} onChange={selectVisible}/></th><th><button className="sort-button" onClick={() => { setSort("name"); setSortAsc(sort === "name" ? !sortAsc : true); }}>저장소 <ArrowDownUp size={12}/></button></th><th>상태</th><th><button className="sort-button" onClick={() => { setSort("updated"); setSortAsc(sort === "updated" ? !sortAsc : false); }}>마지막 업데이트 <ArrowDownUp size={12}/></button></th><th>마지막 push</th><th><button className="sort-button" onClick={() => { setSort("stars"); setSortAsc(sort === "stars" ? !sortAsc : false); }}>별 <ArrowDownUp size={12}/></button></th><th> </th></tr></thead><tbody>
          {rows.map(r => <tr key={r.id} className={`${selected.includes(r.id) ? "row-selected" : ""}`}><td className="check-col"><input aria-label={`${r.name} 선택`} type="checkbox" disabled={r.protected} checked={selected.includes(r.id)} onChange={() => toggleSelect(r.id)}/></td><td><div className="repo-name-cell"><div className={`repo-icon ${r.protected ? "protected-icon" : ""}`}><Code2 size={15}/></div><div className="repo-name-content"><div className="repo-title">{r.name}{r.visibility === "Private" ? <LockKeyhole className="private-icon" size={12}/> : null}{r.protected ? <ShieldCheck className="protected-mark" size={13}/> : null}</div><div className="repo-description">{r.description}</div></div></div></td><td><span className={`status-pill ${r.archived ? "status-archived" : inactivityDays(r) >= threshold ? "status-inactive" : "status-active"}`}><span/>{r.archived ? "아카이브" : inactivityDays(r) >= threshold ? "비활성" : "활성"}</span></td><td><span className="date-main">{fmtDate(r.updatedAt)}</span></td><td><span className="date-relative">{relative(r.pushedAt)}</span></td><td><span className="stars-cell"><Star size={13}/>{r.stars}</span></td><td><button className={`row-menu ${r.protected ? "is-protected" : ""}`} aria-label={r.protected ? `${r.name} 보호 해제` : `${r.name} 보호`} onClick={() => toggleProtection(r.id)} title={r.protected ? "보호 해제" : "저장소 보호"}>{r.protected ? <ShieldCheck size={16}/> : <MoreHorizontal size={17}/>}</button></td></tr>)}
          {rows.length === 0 && <tr><td colSpan={7}><div className="empty-state"><Search size={22}/><b>저장소를 찾지 못했어요</b><span>검색어나 필터를 바꿔 다시 살펴보세요.</span><button onClick={() => { setQuery(""); setVisibility("All visibility"); setActivity("All activity"); }}>필터 초기화</button></div></td></tr>}
          </tbody></table></div>
          <div className="table-footer"><span>{filtered.length === 0 ? "0" : (page - 1) * perPage + 1}–{Math.min(page * perPage, filtered.length)}개 표시 <span className="footer-total">of {filtered.length} 저장소</span></span><div className="pagination"><button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>이전</button><span>{page} / {pages}</span><button disabled={page >= pages} onClick={() => setPage(p => p + 1)}>다음</button></div></div>
        </section>
        <footer className="page-footer"><span><ShieldCheck size={13}/>안전한 정리를 위해 모든 작업은 직접 확인 후 실행됩니다.</span><span>GitPrune · 깃치기 <span className="footer-version">v0.1 demo</span></span></footer>
      </div>
    </main>
    {selected.length > 0 && <div className="selection-bar"><div className="selection-count"><div className="selection-check"><Check size={13}/></div><b>{selected.length}개 선택됨</b><button onClick={() => setSelected([])}>선택 해제</button></div><div className="selection-actions"><button className="selection-secondary" onClick={() => startAction("unarchive")}><Archive size={15}/>아카이브 해제</button><button className="selection-secondary" onClick={() => startAction("archive")}><Archive size={15}/>아카이브</button><button className="selection-danger" onClick={() => startAction("delete")}><Trash2 size={15}/>삭제</button></div></div>}

    {action && <div className="modal-scrim" role="presentation"><div className="confirm-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      {results ? <><div className="modal-icon success-modal"><CheckCircle2 size={22}/></div><h3 id="modal-title">작업 결과</h3><p className="modal-intro">데모 시뮬레이션 결과예요. GitHub에는 아무 변경도 하지 않았습니다.</p><div className="result-summary"><span className="result-success">성공 {results.filter(x => x.ok).length}</span><span className="result-failed">실패 {results.filter(x => !x.ok).length}</span><span>전체 {results.length}</span></div><div className="result-list">{results.map((r, i) => <div key={i}><span className={r.ok ? "result-dot-ok" : "result-dot-fail"}/><b>{r.name}</b><span>{r.ok ? "데모 완료" : "실패"}</span></div>)}</div><div className="modal-footer"><button className="primary-action" onClick={() => { setAction(null); setResults(null); }}>완료</button></div></> : <>
      <button className="modal-close" onClick={() => !working && setAction(null)} aria-label="닫기" disabled={working}><X size={17}/></button><div className={`modal-icon ${action === "delete" ? "danger-modal" : "archive-modal"}`}>{action === "delete" ? <Trash2 size={20}/> : <Archive size={20}/>}</div>
      <h3 id="modal-title">{action === "delete" ? "저장소를 영구 삭제할까요?" : `${tabLabel}할까요?`}</h3><p className="modal-intro">{action === "delete" ? "삭제한 저장소와 모든 내용은 복구할 수 없습니다. 아래 목록을 꼼꼼히 확인해 주세요." : "선택한 저장소를 확인해 주세요. 보호된 저장소는 작업 대상에서 제외됩니다."}</p>
      <div className="operation-label"><span>작업</span><b className={action === "delete" ? "danger-text" : ""}>{tabLabel}</b><span>대상 저장소</span><b>{actionable.length}개</b></div>
      {working && <div className="progress-area"><div className="progress-label"><span>작업 진행 중</span><b>{progress} / {actionable.length}</b></div><div className="progress-track"><div style={{ width: `${actionable.length ? progress / actionable.length * 100 : 0}%` }}/></div><small>{actionable[Math.min(progress, actionable.length - 1)]?.name || "마무리 중..."}</small></div>}
      <div className="target-repos">{eligible.map(r => <div className={`target-row ${r.protected ? "target-protected" : ""}`} key={r.id}><span>{r.protected ? <Shield size={14}/> : <Code2 size={14}/>}</span><span>{r.name}</span>{r.protected ? <small>보호됨 · 제외</small> : <Check size={14} className="target-check"/>}</div>)}</div>
      {action === "delete" && !working && <div className="delete-confirm"><label htmlFor="delete-confirm-input">확인을 위해 <b>DELETE</b>를 입력하세요</label><input id="delete-confirm-input" value={deleteText} onChange={e => setDeleteText(e.target.value)} placeholder="DELETE" autoComplete="off"/><p><Shield size={13}/>이 작업은 되돌릴 수 없으며 저장소 전체가 영구 제거됩니다.</p></div>}
      <div className="modal-footer"><button className="cancel-button" disabled={working} onClick={() => setAction(null)}>취소</button><button className={action === "delete" ? "delete-action" : "primary-action"} disabled={working || !actionable.length || (action === "delete" && deleteText !== "DELETE")} onClick={execute}>{working ? "처리 중…" : action === "delete" ? "영구 삭제" : tabLabel}</button></div>
      </>}
    </div></div>}

    {settings && <div className="modal-scrim" onClick={e => e.target === e.currentTarget && setSettings(false)}><div className="settings-modal" role="dialog" aria-modal="true"><div className="settings-head"><div><div className="eyebrow">PREFERENCES</div><h3>설정</h3></div><button className="icon-btn" onClick={() => setSettings(false)}><X size={18}/></button></div><div className="settings-group"><h4>일반</h4><div className="setting-row"><div><b>테마</b><small>대시보드의 표시 테마를 선택하세요.</small></div><button className="theme-toggle" onClick={toggleTheme}>{dark ? <Moon size={15}/> : <Sun size={15}/>} {dark ? "다크" : "라이트"}</button></div><div className="setting-row"><div><b>언어</b><small>앱 인터페이스 언어</small></div><select className="filter-select"><option>한국어</option><option>English</option></select></div><div className="setting-row"><div><b>비활성 기준</b><small>이 기간 동안 push가 없으면 후보로 추천해요.</small></div><select className="filter-select" value={threshold} onChange={e => setThreshold(Number(e.target.value))}><option value={30}>30일</option><option value={90}>90일</option><option value={180}>180일</option><option value={365}>365일</option></select></div></div><div className="settings-group"><h4>GitHub 연결</h4><div className="github-connect-card"><div className="github-card-icon"><Github size={18}/></div><div><b>GitHub 계정</b><small>{connected ? `@${githubUser?.login} 프로필 확인됨 · 저장소는 샘플` : "연결되지 않음 · 현재 데모 모드"}</small></div><button className="outline-button small" onClick={() => connected ? void disconnectGitHub() : void connectGitHub()}>{connected ? "로그아웃" : "연결하기"}</button></div><p className="permission-note"><LockKeyhole size={13}/>현재 OAuth는 프로필 확인(read:user)만 허용하며 저장소 권한은 요청하지 않아요. 실제 저장소 연결·작업은 아직 활성화되지 않았습니다.</p></div><div className="settings-group"><h4>보호 저장소 <span>{repos.filter(r => r.protected).length}</span></h4><div className="protected-list">{repos.filter(r => r.protected).map(r => <div key={r.id}><span className="protected-mini"><ShieldCheck size={14}/></span><b>{r.name}</b><button onClick={() => toggleProtection(r.id)}>보호 해제</button></div>)}</div><div className="pattern-input"><label>이름 패턴 보호</label><input placeholder="예: prod-*, personal-*" onKeyDown={e => { if (e.key === "Enter" && e.currentTarget.value) { toast.success(`패턴 “${e.currentTarget.value}”은(는) 이 데모에서 저장되지 않습니다.`); e.currentTarget.value = ""; } }}/><small>데모 패턴은 저장되지 않으며 샘플 저장소만 보호할 수 있어요.</small></div></div><div className="settings-footer"><span>GitPrune · 데모 환경</span><button className="primary-action" onClick={() => setSettings(false)}>완료</button></div></div></div>}
  </div>;
}

function StatCard({ icon, label, value, detail, tone }: { icon: React.ReactNode; label: string; value: number; detail: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}>{icon}</div><div className="stat-label">{label}</div><div className="stat-number">{value}<span className="stat-unit">개</span></div><div className="stat-detail">{detail}</div></div>;
}
function ScissorsMark() { return <svg width="25" height="25" viewBox="0 0 26 26" fill="none" aria-hidden="true"><path d="M8.2 8.8 18.7 19.3M8.2 17.2 18.7 6.7M7.2 12.6c-1.9 0-3.4-1.5-3.4-3.4s1.5-3.4 3.4-3.4 3.4 1.5 3.4 3.4-1.5 3.4-3.4 3.4Zm0 8.6c-1.9 0-3.4-1.5-3.4-3.4s1.5-3.4 3.4-3.4 3.4 1.5 3.4 3.4-1.5 3.4-3.4 3.4ZM18.7 6.7l3.1 3.1m-3.1 9.5 3.1-3.1" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/><path d="M19.1 19.4c1.2 1.4 3.4.1 2.7-1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>;}
