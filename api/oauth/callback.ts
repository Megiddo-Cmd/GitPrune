import {
  clearStateCookie,
  createSessionCookie,
  constantTimeEqual,
  getCookie,
  getOAuthConfig,
  getQueryParameter,
  OAUTH_STATE_COOKIE,
  redirectHome,
  setApiSecurityHeaders,
} from "../../serverless/githubOAuth.js";
import type { GitHubProfile } from "../../serverless/githubOAuth.js";
import type { ApiRequest, ApiResponse } from "../../serverless/http.js";

type GitHubTokenResponse = { access_token?: unknown; error?: unknown };
type GitHubUserResponse = {
  id?: unknown;
  login?: unknown;
  name?: unknown;
  avatar_url?: unknown;
};

function finishWithError(res: ApiResponse, reason: "access_denied" | "provider_disabled" | "server_error"): void {
  res.setHeader("Set-Cookie", clearStateCookie());
  redirectHome(res, reason);
}

function asProfile(value: GitHubUserResponse): GitHubProfile | null {
  if (!Number.isSafeInteger(value.id) || (value.id as number) <= 0) return null;
  if (typeof value.login !== "string" || !/^[A-Za-z0-9-]{1,39}$/.test(value.login)) return null;
  const name = typeof value.name === "string" ? value.name.slice(0, 100) : null;
  let avatarUrl: string | null = null;
  if (typeof value.avatar_url === "string") {
    try {
      const parsed = new URL(value.avatar_url);
      if (parsed.protocol === "https:" && parsed.hostname === "avatars.githubusercontent.com") avatarUrl = parsed.toString();
    } catch { /* ignore an invalid provider avatar URL */ }
  }
  return { id: value.id as number, login: value.login, name, avatarUrl };
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  setApiSecurityHeaders(res);
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const providerError = getQueryParameter(req, "error");
  if (providerError) {
    finishWithError(res, providerError === "access_denied" ? "access_denied" : "server_error");
    return;
  }

  const code = getQueryParameter(req, "code");
  const state = getQueryParameter(req, "state");
  const stateCookie = getCookie(req, OAUTH_STATE_COOKIE);
  if (!code || code.length > 2048 || !state || state.length > 256 || !stateCookie || !constantTimeEqual(state, stateCookie)) {
    finishWithError(res, "server_error");
    return;
  }

  const config = getOAuthConfig();
  if (!config) {
    finishWithError(res, "provider_disabled");
    return;
  }

  try {
    const tokenResponse = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/x-www-form-urlencoded",
        "User-Agent": "GitPrune",
      },
      body: new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        code,
        redirect_uri: config.callbackUrl,
      }),
      signal: AbortSignal.timeout(10_000),
    });
    const tokenData = await tokenResponse.json().catch(() => null) as GitHubTokenResponse | null;
    if (!tokenResponse.ok || !tokenData || typeof tokenData.access_token !== "string" || tokenData.error) {
      finishWithError(res, "server_error");
      return;
    }

    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${tokenData.access_token}`,
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "GitPrune",
      },
      signal: AbortSignal.timeout(10_000),
    });
    const userData = await userResponse.json().catch(() => null) as GitHubUserResponse | null;
    const profile = userResponse.ok && userData ? asProfile(userData) : null;
    if (!profile) {
      finishWithError(res, "server_error");
      return;
    }

    // The OAuth access token is used only for this profile lookup and is never persisted.
    res.setHeader("Set-Cookie", [clearStateCookie(), createSessionCookie(profile, config.sessionSecret)]);
    res.redirect(302, config.appUrl.toString());
  } catch {
    finishWithError(res, "server_error");
  }
}
