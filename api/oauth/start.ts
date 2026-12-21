import {
  createAuthorizationUrl,
  createOAuthState,
  createStateCookie,
  getOAuthConfig,
  getQueryParameter,
  redirectHome,
  setApiSecurityHeaders,
} from "../../serverless/githubOAuth.js";
import type { ApiRequest, ApiResponse } from "../../serverless/http.js";

export default function handler(req: ApiRequest, res: ApiResponse): void {
  setApiSecurityHeaders(res);
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const provider = getQueryParameter(req, "provider");
  if (provider && provider !== "github") {
    res.status(400).json({ error: "unsupported_provider" });
    return;
  }

  const config = getOAuthConfig();
  if (!config) {
    redirectHome(res, "provider_disabled");
    return;
  }

  const state = createOAuthState();
  res.setHeader("Set-Cookie", createStateCookie(state));
  res.redirect(302, createAuthorizationUrl(config, state).toString());
}
