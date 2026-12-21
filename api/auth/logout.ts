import { clearSessionCookie, getAppUrl, setApiSecurityHeaders } from "../../serverless/githubOAuth.js";
import type { ApiRequest, ApiResponse } from "../../serverless/http.js";

export default function handler(req: ApiRequest, res: ApiResponse): void {
  setApiSecurityHeaders(res);
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const origin = req.headers.origin;
  const appUrl = getAppUrl();
  if (origin && (!appUrl || origin !== appUrl.origin)) {
    res.status(403).json({ error: "origin_not_allowed" });
    return;
  }

  res.setHeader("Set-Cookie", clearSessionCookie());
  res.status(200).json({ ok: true });
}
