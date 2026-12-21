import { readSession, setApiSecurityHeaders } from "../../serverless/githubOAuth.js";
import type { ApiRequest, ApiResponse } from "../../serverless/http.js";

export default function handler(req: ApiRequest, res: ApiResponse): void {
  setApiSecurityHeaders(res);
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    res.status(405).json({ error: "method_not_allowed" });
    return;
  }

  const session = readSession(req);
  if (!session) {
    res.status(401).json({ user: null });
    return;
  }
  res.status(200).json({
    user: {
      id: session.id,
      login: session.login,
      name: session.name,
      avatarUrl: session.avatarUrl,
    },
  });
}
