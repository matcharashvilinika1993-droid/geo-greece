import type { Request, Response, NextFunction } from "express";
import { getSetting } from "../lib/settings";

// Returns 503 to public traffic when maintenance mode is on. Admin auth routes
// and admin APIs stay reachable so operators can turn maintenance back off.
export async function maintenanceGate(req: Request, res: Response, next: NextFunction): Promise<void> {
  const path = req.path;
  // /settings/public must stay reachable so the public banner can render
  // the maintenance message itself. /admin/* and /healthz also exempt so
  // operators can lift maintenance.
  if (
    path.startsWith("/admin") ||
    path.startsWith("/healthz") ||
    path === "/settings/public"
  ) {
    next();
    return;
  }
  try {
    const mode = await getSetting<{ enabled: boolean; message?: string }>("maintenance_mode");
    if (mode?.enabled) {
      res.status(503).json({ error: "maintenance", message: mode.message ?? "Temporarily offline" });
      return;
    }
  } catch (err) {
    req.log.warn({ err }, "Maintenance check failed — allowing through");
  }
  next();
}
