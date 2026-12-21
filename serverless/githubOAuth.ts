import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { parse as parseCookie } from "cookie";
import type { ApiRequest, ApiResponse } from "./http.js";

export const SESSION_COOKIE = "__Host-gitprune_session";
export const OAUTH_STATE_COOKIE = "__Host-gitprune_oauth_state";
export const OAUTH_STATE_TTL_SECONDS = 10 * 60;
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;
export const GITHUB_SCOPE = "read:user";
const SESSION_AAD = Buffer.from("gitprune:session:v1", "utf8");
const FALLBACK_APP_URL = "https://gitprune.vercel.app/";

export type GitHubProfile = {
  id: number;
  login: string;
  name: string | null;
  avatarUrl: string | null;
};

export type GitHubSession = GitHubProfile & {
  issuedAt: number;
  expiresAt: number;
};

export type OAuthConfig = {
  clientId: string;
  clientSecret: string;
  sessionSecret: string;
  appUrl: URL;
  callbackUrl: string;
};

export type OAuthConfigStatus = {
  appUrl: boolean;
  githubClientId: boolean;
  githubClientSecret: boolean;
  githubSessionSecret: boolean;
};

export function getAppUrl(): URL | null {
  const raw = process.env.APP_URL?.trim();
  if (!raw) return null;

  try {
    const parsed = new URL(raw);
    const isLoopback = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
    if (parsed.username || parsed.password || parsed.search || parsed.hash || parsed.pathname !== "/") return null;
    if (parsed.protocol !== "https:" && !(isLoopback && parsed.protocol === "http:")) return null;
    return new URL(parsed.origin);
  } catch {
    return null;
  }
}

export function getOAuthConfigStatus(): OAuthConfigStatus {
  const sessionSecret = process.env.GITHUB_SESSION_SECRET?.trim() ?? "";
  return {
    appUrl: getAppUrl() !== null,
    githubClientId: Boolean(process.env.GITHUB_CLIENT_ID?.trim()),
    githubClientSecret: Boolean(process.env.GITHUB_CLIENT_SECRET?.trim()),
    githubSessionSecret: sessionSecret.length >= 32,
  };
}

export function getOAuthConfig(): OAuthConfig | null {
  const clientId = process.env.GITHUB_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_CLIENT_SECRET?.trim();
  const sessionSecret = process.env.GITHUB_SESSION_SECRET?.trim();
  const appUrl = getAppUrl();
  if (!clientId || !clientSecret || !sessionSecret || sessionSecret.length < 32 || !appUrl) return null;
  return {
    clientId,
    clientSecret,
    sessionSecret,
    appUrl,
    callbackUrl: new URL("/api/oauth/callback", appUrl).toString(),
  };
}

export const isOAuthConfigured = () => getOAuthConfig() !== null;

export function createAuthorizationUrl(config: OAuthConfig, state: string): URL {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("redirect_uri", config.callbackUrl);
  url.searchParams.set("scope", GITHUB_SCOPE);
  url.searchParams.set("state", state);
  return url;
}

export function createOAuthState(): string {
  return randomBytes(32).toString("base64url");
}

export function constantTimeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left, "utf8");
  const b = Buffer.from(right, "utf8");
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

export function getQueryParameter(req: ApiRequest, name: string): string | null {
  try {
    return new URL(req.url ?? "/", "https://gitprune.invalid").searchParams.get(name);
  } catch {
    return null;
  }
}

function readCookies(req: ApiRequest): Record<string, string | undefined> {
  const header = req.headers.cookie;
  const raw = Array.isArray(header) ? header.join("; ") : header ?? "";
  try {
    return parseCookie(raw);
  } catch {
    return {};
  }
}

export function getCookie(req: ApiRequest, name: string): string | undefined {
  return req.cookies?.[name] ?? readCookies(req)[name];
}

function serializeSecureCookie(name: string, value: string, maxAge: number): string {
  return `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

export function createStateCookie(state: string): string {
  return serializeSecureCookie(OAUTH_STATE_COOKIE, state, OAUTH_STATE_TTL_SECONDS);
}

export function clearStateCookie(): string {
  return `${serializeSecureCookie(OAUTH_STATE_COOKIE, "", 0)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

function sessionKey(secret: string): Buffer {
  return createHash("sha256").update(secret, "utf8").digest();
}

export function encryptSession(profile: GitHubProfile, secret: string, nowMs = Date.now()): string {
  if (secret.length < 32) throw new Error("Session secret must be at least 32 characters");
  const issuedAt = Math.floor(nowMs / 1000);
  const session: GitHubSession = {
    ...profile,
    issuedAt,
    expiresAt: issuedAt + SESSION_TTL_SECONDS,
  };
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", sessionKey(secret), iv);
  cipher.setAAD(SESSION_AAD);
  const ciphertext = Buffer.concat([
    cipher.update(JSON.stringify(session), "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([Buffer.from([1]), iv, cipher.getAuthTag(), ciphertext]).toString("base64url");
}

function validProfile(value: unknown): value is GitHubSession {
  if (!value || typeof value !== "object") return false;
  const session = value as Partial<GitHubSession>;
  return Number.isSafeInteger(session.id) && (session.id ?? 0) > 0
    && typeof session.login === "string" && /^[A-Za-z0-9-]{1,39}$/.test(session.login)
    && (session.name === null || (typeof session.name === "string" && session.name.length <= 100))
    && (session.avatarUrl === null || (typeof session.avatarUrl === "string" && session.avatarUrl.startsWith("https://avatars.githubusercontent.com/")))
    && Number.isSafeInteger(session.issuedAt) && Number.isSafeInteger(session.expiresAt);
}

export function decryptSession(token: string, secret: string, nowMs = Date.now()): GitHubSession | null {
  if (secret.length < 32 || token.length > 4096 || !/^[A-Za-z0-9_-]+$/.test(token)) return null;
  try {
    const packed = Buffer.from(token, "base64url");
    if (packed.length < 30 || packed[0] !== 1) return null;
    const iv = packed.subarray(1, 13);
    const tag = packed.subarray(13, 29);
    const ciphertext = packed.subarray(29);
    const decipher = createDecipheriv("aes-256-gcm", sessionKey(secret), iv);
    decipher.setAAD(SESSION_AAD);
    decipher.setAuthTag(tag);
    const plaintext = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
    const session: unknown = JSON.parse(plaintext);
    if (!validProfile(session)) return null;
    const nowSeconds = Math.floor(nowMs / 1000);
    if (session.expiresAt <= nowSeconds || session.issuedAt > nowSeconds + 60
      || session.expiresAt <= session.issuedAt
      || session.expiresAt - session.issuedAt > SESSION_TTL_SECONDS) return null;
    return session;
  } catch {
    return null;
  }
}

export function createSessionCookie(profile: GitHubProfile, secret: string): string {
  return serializeSecureCookie(SESSION_COOKIE, encryptSession(profile, secret), SESSION_TTL_SECONDS);
}

export function clearSessionCookie(): string {
  return `${serializeSecureCookie(SESSION_COOKIE, "", 0)}; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export function readSession(req: ApiRequest): GitHubSession | null {
  const token = getCookie(req, SESSION_COOKIE);
  const secret = process.env.GITHUB_SESSION_SECRET?.trim();
  return token && secret ? decryptSession(token, secret) : null;
}

export function setApiSecurityHeaders(res: ApiResponse): void {
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Pragma", "no-cache");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
}

export function redirectHome(res: ApiResponse, reason: "access_denied" | "provider_disabled" | "server_error"): void {
  const home = getAppUrl() ?? new URL(FALLBACK_APP_URL);
  home.search = "";
  home.hash = "";
  home.searchParams.set("login_error", reason);
  res.redirect(302, home.toString());
}
