import express, { type Express } from "express";
import cors from "cors";
import pinoHttp from "pino-http";
import session from "express-session";
import router from "./routes";
import { logger } from "./lib/logger";
import { ensureAdminUser } from "./lib/admin-seed";
import { verifyOrigin } from "./middlewares/verify-origin";

const app: Express = express();

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const sessionSecret = process.env.SESSION_SECRET;
if (!sessionSecret) {
  throw new Error("SESSION_SECRET environment variable is required");
}
app.set("trust proxy", 1);
app.use(
  session({
    name: "connect.sid",
    secret: sessionSecret,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      // The app is served inside Replit's preview iframe, which is a cross-site
      // context (top-level page is replit.com, the app is on *.replit.dev). A
      // SameSite=Lax cookie is NOT sent on requests originating from a
      // cross-site iframe, which makes every authenticated request 401 right
      // after login. SameSite=None lets the cookie ride those requests, and it
      // REQUIRES Secure — which is fine because both the dev preview and
      // production are served over HTTPS through the proxy (trust proxy is set).
      sameSite: "none",
      secure: true,
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  }),
);

// CSRF protection must run before the routes, since the SameSite=None session
// cookie no longer prevents the browser from sending it on cross-site POSTs.
app.use("/api", verifyOrigin);
app.use("/api", router);

ensureAdminUser().catch((err) => {
  logger.error({ err }, "Failed to seed admin user");
});

export default app;
