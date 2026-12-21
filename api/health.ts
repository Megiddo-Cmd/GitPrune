import { getOAuthConfigStatus, isOAuthConfigured, setApiSecurityHeaders } from "../serverless/githubOAuth.js";
import type { ApiRequest, ApiResponse } from "../serverless/http.js";

export default function handler(req: ApiRequest, res: ApiResponse): void {
  setApiSecurityHeaders(res);
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }
  res.status(200).json({
    status: "ok",
    githubOAuthConfigured: isOAuthConfigured(),
    configuration: getOAuthConfigStatus(),
  });
}
