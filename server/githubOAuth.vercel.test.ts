import { parse as parseCookie } from "cookie";
import { afterEach, describe, expect, it, vi } from "vitest";
import callbackHandler from "../api/oauth/callback";
import startHandler from "../api/oauth/start";
import {
  decryptSession,
  encryptSession,
  getOAuthConfigStatus,
  GITHUB_SCOPE,
  OAUTH_STATE_COOKIE,
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  type GitHubProfile,
} from "../serverless/githubOAuth";
import type { ApiRequest, ApiResponse } from "../serverless/http";

const SESSION_SECRET = "test-only-random-secret-string-long-enough-0001";
const profile: GitHubProfile = {
  id: 42,
  login: "junho-dev",
  name: "Junho",
  avatarUrl: "https://avatars.githubusercontent.com/u/42?v=4",
};

function request(url: string, options: { method?: string; cookie?: string; origin?: string } = {}): ApiRequest {
  return {
    method: options.method ?? "GET",
    url,
    headers: {
      cookie: options.cookie,
      origin: options.origin,
    },
  } as unknown as ApiRequest;
}

class FakeResponse {
  statusCode = 200;
  headers = new Map<string, string | string[]>();
  body: unknown;
  location: string | undefined;

  setHeader(name: string, value: string | number | readonly string[]): this {
    this.headers.set(name.toLowerCase(), typeof value === "number" ? String(value) : value as string | string[]);
    return this;
  }
  getHeader(name: string): string | string[] | undefined { return this.headers.get(name.toLowerCase()); }
  status(code: number): this { this.statusCode = code; return this; }
  json(body: unknown): this { this.body = body; return this; }
  redirect(statusCode: number, url: string): this { this.statusCode = statusCode; this.location = url; return this; }
  asApiResponse(): ApiResponse { return this as unknown as ApiResponse; }
}

function setupOAuthEnvironment() {
  vi.stubEnv("APP_URL", "https://gitprune.vercel.app");
  vi.stubEnv("GITHUB_CLIENT_ID", "github-client-id-test");
  vi.stubEnv("GITHUB_CLIENT_SECRET", "github-client-secret-test");
  vi.stubEnv("GITHUB_SESSION_SECRET", SESSION_SECRET);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Vercel GitHub OAuth", () => {
  it("reports configuration validity without exposing secret values", () => {
    setupOAuthEnvironment();
    expect(getOAuthConfigStatus()).toEqual({
      appUrl: true,
      githubClientId: true,
      githubClientSecret: true,
      githubSessionSecret: true,
    });
  });

  it("encrypts session identity, expires it, and rejects tampering", () => {
    const now = 1_800_000_000_000;
    const token = encryptSession(profile, SESSION_SECRET, now);
    expect(token).not.toContain(profile.login);
    expect(decryptSession(token, SESSION_SECRET, now + 1_000)).toMatchObject({
      id: profile.id,
      login: profile.login,
      name: profile.name,
      expiresAt: Math.floor(now / 1000) + SESSION_TTL_SECONDS,
    });
    expect(decryptSession(`${token.slice(0, -1)}x`, SESSION_SECRET, now + 1_000)).toBeNull();
    expect(decryptSession(token, `${SESSION_SECRET}wrong`, now + 1_000)).toBeNull();
    expect(decryptSession(token, SESSION_SECRET, now + (SESSION_TTL_SECONDS + 1) * 1_000)).toBeNull();
  });

  it("starts an OAuth flow with exact callback, one-time state cookie, and identity-only scope", () => {
    setupOAuthEnvironment();
    const res = new FakeResponse();
    startHandler(request("/api/oauth/start?provider=github"), res.asApiResponse());

    expect(res.statusCode).toBe(302);
    const location = new URL(res.location!);
    expect(location.origin + location.pathname).toBe("https://github.com/login/oauth/authorize");
    expect(location.searchParams.get("client_id")).toBe("github-client-id-test");
    expect(location.searchParams.get("redirect_uri")).toBe("https://gitprune.vercel.app/api/oauth/callback");
    expect(location.searchParams.get("scope")).toBe(GITHUB_SCOPE);
    expect(location.searchParams.get("scope")).not.toContain("repo");
    const stateCookie = String(res.getHeader("set-cookie"));
    expect(stateCookie).toContain(`${OAUTH_STATE_COOKIE}=`);
    expect(stateCookie).toContain("HttpOnly");
    expect(stateCookie).toContain("Secure");
    expect(stateCookie).toContain("SameSite=Lax");
    expect(location.searchParams.get("state")).toBeTruthy();
    expect(parseCookie(stateCookie)[OAUTH_STATE_COOKIE]).toBe(location.searchParams.get("state"));
  });

  it("rejects a callback with mismatched state before contacting GitHub", async () => {
    setupOAuthEnvironment();
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    const res = new FakeResponse();
    await callbackHandler(request("/api/oauth/callback?code=authorization-code&state=attacker-state", {
      cookie: `${OAUTH_STATE_COOKIE}=browser-state`,
    }), res.asApiResponse());

    expect(fetchMock).not.toHaveBeenCalled();
    expect(res.statusCode).toBe(302);
    expect(res.location).toBe("https://gitprune.vercel.app/?login_error=server_error");
    expect(String(res.getHeader("set-cookie"))).toContain(`${OAUTH_STATE_COOKIE}=`);
  });

  it("exchanges a valid code, discards the token, and issues only an encrypted HttpOnly session", async () => {
    setupOAuthEnvironment();
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ access_token: "transient-access-token", scope: "read:user", token_type: "bearer" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({
        id: profile.id,
        login: profile.login,
        name: profile.name,
        avatar_url: profile.avatarUrl,
      }), { status: 200 }));
    vi.stubGlobal("fetch", fetchMock);
    const state = "valid-state-from-the-browser";
    const res = new FakeResponse();
    await callbackHandler(request(`/api/oauth/callback?code=authorization-code&state=${encodeURIComponent(state)}`, {
      cookie: `${OAUTH_STATE_COOKIE}=${state}`,
    }), res.asApiResponse());

    expect(fetchMock).toHaveBeenCalledTimes(2);
    const tokenExchange = fetchMock.mock.calls[0][1] as RequestInit;
    expect(String(tokenExchange.body)).toContain("code=authorization-code");
    expect(String(tokenExchange.body)).toContain("redirect_uri=https%3A%2F%2Fgitprune.vercel.app%2Fapi%2Foauth%2Fcallback");
    expect(res.statusCode).toBe(302);
    expect(res.location).toBe("https://gitprune.vercel.app/");
    const setCookies = res.getHeader("set-cookie");
    expect(Array.isArray(setCookies)).toBe(true);
    const sessionCookie = (setCookies as string[]).find(value => value.startsWith(`${SESSION_COOKIE}=`))!;
    expect(sessionCookie).toContain("HttpOnly");
    expect(sessionCookie).toContain("Secure");
    expect(sessionCookie).toContain("SameSite=Lax");
    expect(sessionCookie).not.toContain("transient-access-token");
    const rawValue = sessionCookie.slice(`${SESSION_COOKIE}=`.length).split(";")[0];
    expect(decryptSession(rawValue, SESSION_SECRET)).toMatchObject({ id: profile.id, login: profile.login });
  });
});
