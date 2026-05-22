import { Router, type IRouter } from "express";
import healthRouter from "./health";
import listingsRouter from "./listings";
import usersRouter from "./users";
import messagesRouter from "./messages";
import statsRouter from "./stats";
import categoriesRouter from "./categories";

const router: IRouter = Router();

router.use(healthRouter);
router.use(listingsRouter);
router.use(usersRouter);
router.use(messagesRouter);
router.use(statsRouter);
router.use(categoriesRouter);

export default router;
