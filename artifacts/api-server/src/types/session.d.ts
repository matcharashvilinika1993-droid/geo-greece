import "express-session";

declare module "express-session" {
  interface SessionData {
    // Admin session (set by /admin/auth/login)
    adminUserId?: number;
    adminName?: string;
    adminPhone?: string;
    // Regular user session (set by /auth/login + /auth/verify-phone)
    userId?: number;
    userName?: string;
    userPhone?: string;
  }
}
