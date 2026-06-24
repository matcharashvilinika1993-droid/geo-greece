import type { Request, Response, NextFunction } from "express";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

// Hosts that are legitimately allowed to make state-changing requests: the host
// this request was served on (proxy-aware because trust proxy is set) plus the
// Replit-provided dev preview and deployment domains.
function allowedHosts(req: Request): Set<string> {
  const hosts = new Set<string>();
  const host = req.get("host");
  if (host) hosts.add(host.toLowerCase());
  const fromEnv = [
    ...(process.env.REPLIT_DOMAINS?.split(",") ?? []),
    process.env.REPLIT_DEV_DOMAIN,
  ];
  for (const d of fromEnv) {
    const trimmed = d?.trim().toLowerCase();
    if (trimmed) hosts.add(trimmed);
  }
  return hosts;
}

function hostOf(value: string | undefined): string | null {
  if (!value) return null;
  try {
    return new URL(value).host.toLowerCase();
  } catch {
    return null;
  }
}

// CSRF defense for cookie-authenticated, state-changing requests.
//
// The session cookie is SameSite=None (required so the browser sends it from
// Replit's cross-site preview iframe). That removes the SameSite gate that
// previously blocked cross-site POSTs, so we compensate by requiring unsafe
// requests to originate from an allowed origin. The app's own requests (and the
// preview iframe) always carry a matching Origin; a cross-site forgery does not.
//
// Fails OPEN when neither Origin nor Referer is present: browsers always attach
// Origin to cross-site unsafe requests, so a missing one means a non-browser
// client (curl, server-to-server) that does not carry the session cookie
// implicitly — blocking those would break legitimate tooling without adding
// protection.
export function verifyOrigin(req: Request, res: Response, next: NextFunction): void {
  if (!UNSAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  const claimedHost = hostOf(req.get("origin")) ?? hostOf(req.get("referer"));
  if (!claimedHost || allowedHosts(req).has(claimedHost)) {
    next();
    return;
  }
  req.log.warn(
    { origin: req.get("origin"), referer: req.get("referer") },
    "blocked cross-origin state-changing request",
  );
  res.status(403).json({ error: "Cross-origin request blocked", code: "forbidden_origin" });
}
