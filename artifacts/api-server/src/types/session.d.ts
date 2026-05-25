import "express-session";

declare module "express-session" {
  interface SessionData {
    adminUserId?: number;
    adminName?: string;
    adminPhone?: string;
  }
}
