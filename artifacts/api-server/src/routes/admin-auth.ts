import { Router, type IRouter } from "express";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, usersTable } from "@workspace/db";
import { AdminLoginBody, AdminLoginResponse, AdminMeResponse } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/admin/auth/login", async (req, res): Promise<void> => {
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { phone, password } = parsed.data;

  const [user] = await db.select().from(usersTable).where(eq(usersTable.phone, phone));

  if (!user || !user.passwordHash) {
    res.status(401).json({ error: "Invalid phone number or password" });
    return;
  }

  if (user.isBanned) {
    res.status(403).json({ error: "Account suspended" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid phone number or password" });
    return;
  }

  if (!user.isAdmin) {
    res.status(403).json({ error: "You are not authorized to access the admin panel" });
    return;
  }

  req.session.adminUserId = user.id;
  req.session.adminName = user.name;
  req.session.adminPhone = user.phone ?? "";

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
