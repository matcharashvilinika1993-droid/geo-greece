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
import authRouter from "./auth";
import reportsRouter from "./reports";
import { requireAdmin } from "../middlewares/require-admin";

const router: IRouter = Router();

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
router.use(adminAuthRouter);
router.use(requireAdmin, adminRouter);
router.use(requireAdmin, adminModerationRouter);
router.use(requireAdmin, adminContentRouter);

export default router;
