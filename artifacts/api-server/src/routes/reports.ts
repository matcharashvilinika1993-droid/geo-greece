import { Router, type IRouter } from "express";
import { db, reportsTable } from "@workspace/db";
import { CreateReportBody } from "@workspace/api-zod";
import { serializeDates } from "../lib/serialize";

const router: IRouter = Router();

router.post("/reports", async (req, res): Promise<void> => {
  const parsed = CreateReportBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  // Reports always land in "pending" state — only an admin can resolve/dismiss.
  const [report] = await db
    .insert(reportsTable)
    .values({
      reporterId: parsed.data.reporterId,
      targetType: parsed.data.targetType,
      targetId: parsed.data.targetId,
      reason: parsed.data.reason,
      description: parsed.data.description ?? null,
    })
    .returning();

  res.status(201).json(serializeDates(report));
});

export default router;
