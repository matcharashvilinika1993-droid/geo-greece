import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter from "./listings";
import usersRouter from "./users";
import messagesRouter from "./messages";
import statsRouter from "./stats";
import categoriesRouter from "./categories";
import bannersRouter from "./banners";
import ordersRouter from "./orders";
import shopperRouter from "./shopper";
import adminAuthRouter from "./admin-auth";
import adminRouter from "./admin";
import adminModerationRouter from "./admin-moderation";
import adminContentRouter from "./admin-content";
import adminAnalyticsRouter from "./admin-analytics";
import settingsRouter from "./settings";
import analyticsRouter from "./analytics";
import paymentsRouter from "./payments";
import { maintenanceGate } from "../middlewares/maintenance";
import authRouter from "./auth";
import reportsRouter from "./reports";
import storageRouter from "./storage";
import { requireAdmin } from "../middlewares/require-admin";

const router: IRouter = Router();

// Healthchecks and admin auth must stay reachable in maintenance mode so
// operators can turn maintenance back off. The gate itself short-circuits
// `/admin/*` and `/healthz`.
router.use(maintenanceGate);

router.use(healthRouter);
router.use(authRouter);
router.use(listingsRouter);
router.use(usersRouter);
router.use(messagesRouter);
router.use(statsRouter);
router.use(categoriesRouter);
router.use(bannersRouter);
router.use(ordersRouter);
router.use(shopperRouter);
router.use(reportsRouter);
router.use(settingsRouter);
router.use(analyticsRouter);
router.use(paymentsRouter);
router.use(storageRouter);
router.use(adminAuthRouter);
router.use(requireAdmin, adminRouter);
router.use(requireAdmin, adminModerationRouter);
router.use(requireAdmin, adminContentRouter);
router.use(requireAdmin, adminAnalyticsRouter);

export default router;
