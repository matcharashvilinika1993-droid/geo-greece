import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, usersTable, loginAttemptsTable } from "@workspace/db";
import { AdminLoginBody, AdminLoginResponse, AdminMeResponse } from "@workspace/api-zod";

const router: IRouter = Router();

async function recordAttempt(identifier: string, ip: string | null, userAgent: string | null, success: boolean, reason?: string) {
  try {
    await db.insert(loginAttemptsTable).values({ identifier, ip, userAgent, success, scope: "admin", reason: reason ?? null });
  } catch {
    // never block a login response over an audit insert
  }
}

router.post("/admin/auth/login", async (req, res): Promise<void> => {
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { phone, password } = parsed.data;
  const ip = (req.headers["x-forwarded-for"]?.toString().split(",")[0].trim()) || req.ip || null;
  const ua = req.headers["user-agent"]?.toString().slice(0, 500) || null;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.phone, phone));

  if (!user || !user.passwordHash) {
    await recordAttempt(phone, ip, ua, false, "unknown_phone");
    res.status(401).json({ error: "Invalid phone number or password" });
    return;
  }

  if (user.isBanned) {
    await recordAttempt(phone, ip, ua, false, "banned");
    res.status(403).json({ error: "Account suspended" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    await recordAttempt(phone, ip, ua, false, "bad_password");
    res.status(401).json({ error: "Invalid phone number or password" });
    return;
  }

  if (!user.isAdmin) {
    await recordAttempt(phone, ip, ua, false, "not_admin");
    res.status(403).json({ error: "You are not authorized to access the admin panel" });
    return;
  }

  req.session.adminUserId = user.id;
  req.session.adminName = user.name;
  req.session.adminPhone = user.phone ?? "";

  await recordAttempt(phone, ip, ua, true);
  res.json(AdminLoginResponse.parse({ userId: user.id, name: user.name, phone: user.phone ?? "" }));
});

router.get("/admin/auth/me", async (req, res): Promise<void> => {
  if (!req.session?.adminUserId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }

  res.json(
    AdminMeResponse.parse({
      userId: req.session.adminUserId,
      name: req.session.adminName ?? "Admin",
      phone: req.session.adminPhone ?? "",
    }),
  );
});

router.post("/admin/auth/logout", async (req, res): Promise<void> => {
  req.session.destroy((err) => {
    if (err) {
      req.log.error({ err }, "Failed to destroy session");
      res.status(500).json({ error: "Failed to logout" });
      return;
    }
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out" });
  });
});

export default router;
