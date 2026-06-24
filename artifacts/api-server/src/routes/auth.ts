import { Router, type IRouter, type Request } from "express";
import { eq, and, gt } from "drizzle-orm";
import bcrypt from "bcryptjs";
import { db, usersTable, phoneVerificationsTable } from "@workspace/db";
import {
  RegisterUserBody,
  VerifyPhoneBody,
  VerifyPhoneResponse,
  LoginUserBody,
  LoginUserResponse,
  GetAuthMeResponse,
  RequestPasswordResetBody,
  ResetPasswordBody,
} from "@workspace/api-zod";
import { generateCode, sendSms } from "../lib/sms";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

// Regenerate the session id whenever a request gains privileges (login / phone
// verification) to prevent session fixation: a session id planted by an
// attacker — via the cookie or the bearer fallback — must never become an
// authenticated one. The fresh id is what we return to the client as its token.
function regenerateSession(req: Request): Promise<void> {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => (err ? reject(err) : resolve()));
  });
}

router.post("/auth/register", async (req, res): Promise<void> => {
  const parsed = RegisterUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { phone, password, name } = parsed.data;

  const [existing] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(eq(usersTable.phone, phone));

  if (existing) {
    res.status(409).json({ error: "Phone number already registered" });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);

  await db.insert(usersTable).values({ name, phone, passwordHash, isPhoneVerified: false });

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db.insert(phoneVerificationsTable).values({ phone, code, type: "registration", expiresAt });

  await sendSms(phone, `GEO GREECE: Your verification code is ${code}. Expires in 10 minutes.`);

  const devCode = process.env.NODE_ENV !== "production" ? code : undefined;
  res.status(201).json({ message: "Verification code sent to your phone", ...(devCode ? { devCode } : {}) });
});

router.post("/auth/verify-phone", async (req, res): Promise<void> => {
  const parsed = VerifyPhoneBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { phone, code } = parsed.data;
  const now = new Date();

  const [verification] = await db
    .select()
    .from(phoneVerificationsTable)
    .where(
      and(
        eq(phoneVerificationsTable.phone, phone),
        eq(phoneVerificationsTable.code, code),
        eq(phoneVerificationsTable.type, "registration"),
        eq(phoneVerificationsTable.used, false),
        gt(phoneVerificationsTable.expiresAt, now),
      ),
    );

  if (!verification) {
    res.status(400).json({ error: "Invalid or expired verification code" });
    return;
  }

  await db
    .update(phoneVerificationsTable)
    .set({ used: true })
    .where(eq(phoneVerificationsTable.id, verification.id));

  const [user] = await db
    .update(usersTable)
    .set({ isPhoneVerified: true })
    .where(eq(usersTable.phone, phone))
    .returning();

  if (!user) {
    res.status(404).json({ error: "User not found" });
    return;
  }

  // Phone verification completes registration — start the session immediately
  // so the user can proceed to checkout / posting without a second login.
  await regenerateSession(req);
  req.session.userId = user.id;
  req.session.userName = user.name;
  req.session.userPhone = user.phone ?? "";

  res.json({
    ...VerifyPhoneResponse.parse(
      serializeDates({
        userId: user.id,
        name: user.name,
        phone: user.phone!,
        isPhoneVerified: user.isPhoneVerified,
        avatar: user.avatar,
        membershipType: user.membershipType,
      }),
    ),
    // Cross-site preview iframes block the session cookie; expose the session
    // id so the client can fall back to `Authorization: Bearer` on requests.
    sessionToken: req.sessionID,
  });
});

router.post("/auth/login", async (req, res): Promise<void> => {
  const parsed = LoginUserBody.safeParse(req.body);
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
    res.status(403).json({ error: "This account has been suspended" });
    return;
  }

  if (!user.isPhoneVerified) {
    res.status(403).json({ error: "Please verify your phone number first" });
    return;
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid phone number or password" });
    return;
  }

  await db.update(usersTable).set({ isOnline: true }).where(eq(usersTable.id, user.id));

  // Establish a server-side session — this cookie (not localStorage) is what
  // grants the user access to protected routes like /orders, /checkout, etc.
  await regenerateSession(req);
  req.session.userId = user.id;
  req.session.userName = user.name;
  req.session.userPhone = user.phone ?? "";

  res.json({
    ...LoginUserResponse.parse(
      serializeDates({
        userId: user.id,
        name: user.name,
        phone: user.phone!,
        isPhoneVerified: user.isPhoneVerified,
        avatar: user.avatar,
        membershipType: user.membershipType,
      }),
    ),
    sessionToken: req.sessionID,
  });
});

router.get("/auth/me", async (req, res): Promise<void> => {
  const userId = req.session?.userId;
  if (!userId) {
    res.status(401).json({ error: "Not authenticated" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, userId));
  if (!user || user.isBanned) {
    req.session.destroy(() => { res.status(401).json({ error: "Session no longer valid" }); });
    return;
  }
  res.json(
    GetAuthMeResponse.parse(
      serializeDates({
        userId: user.id,
        name: user.name,
        phone: user.phone ?? "",
        isPhoneVerified: user.isPhoneVerified,
        avatar: user.avatar,
        membershipType: user.membershipType,
      }),
    ),
  );
});

router.post("/auth/logout", async (req, res): Promise<void> => {
  // Fully destroy the server session so no authenticated request (e.g. order
  // creation) can succeed after logout, then clear the session cookie.
  req.session.destroy((err) => {
    if (err) {
      req.log.error({ err }, "failed to destroy session on logout");
      res.status(500).json({ error: "Logout failed" });
      return;
    }
    res.clearCookie("connect.sid");
    res.json({ message: "Logged out" });
  });
});

router.post("/auth/request-reset", async (req, res): Promise<void> => {
  const parsed = RequestPasswordResetBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { phone } = parsed.data;

  const [user] = await db
    .select({ id: usersTable.id })
    .from(usersTable)
    .where(and(eq(usersTable.phone, phone), eq(usersTable.isPhoneVerified, true)));

  if (!user) {
    res.status(404).json({ error: "No verified account found for this phone number" });
    return;
  }

  const code = generateCode();
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

  await db.insert(phoneVerificationsTable).values({ phone, code, type: "password_reset", expiresAt });

  await sendSms(phone, `GEO GREECE: Your password reset code is ${code}. Expires in 10 minutes.`);

  const devCode = process.env.NODE_ENV !== "production" ? code : undefined;
  res.json({ message: "Reset code sent to your phone", ...(devCode ? { devCode } : {}) });
});

router.post("/auth/reset-password", async (req, res): Promise<void> => {
  const parsed = ResetPasswordBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { phone, code, newPassword } = parsed.data;
  const now = new Date();

  const [verification] = await db
    .select()
    .from(phoneVerificationsTable)
    .where(
      and(
        eq(phoneVerificationsTable.phone, phone),
        eq(phoneVerificationsTable.code, code),
        eq(phoneVerificationsTable.type, "password_reset"),
        eq(phoneVerificationsTable.used, false),
        gt(phoneVerificationsTable.expiresAt, now),
      ),
    );

  if (!verification) {
    res.status(400).json({ error: "Invalid or expired reset code" });
    return;
  }

  await db
    .update(phoneVerificationsTable)
    .set({ used: true })
    .where(eq(phoneVerificationsTable.id, verification.id));

  const passwordHash = await bcrypt.hash(newPassword, 10);

  await db.update(usersTable).set({ passwordHash }).where(eq(usersTable.phone, phone));

  res.json({ message: "Password updated successfully. You can now log in." });
});

export default router;
