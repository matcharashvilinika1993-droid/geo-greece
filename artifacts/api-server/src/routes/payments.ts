import { Router, type IRouter } from "express";
import { GetPaymentStatusResponse } from "@workspace/api-zod";
import { getPaymentMode } from "../lib/payments";

const router: IRouter = Router();

router.get("/payments/status", async (_req, res): Promise<void> => {
  res.json(GetPaymentStatusResponse.parse(getPaymentMode()));
});

export default router;
