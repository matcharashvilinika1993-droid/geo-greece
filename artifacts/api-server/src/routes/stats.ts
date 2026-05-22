import { Router, type IRouter } from "express";
import { eq, count, sql } from "drizzle-orm";
import { db, listingsTable, usersTable } from "@workspace/db";
import {
  GetPlatformStatsResponse,
  GetCategoryCountsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/stats", async (_req, res): Promise<void> => {
  const [totalListingsRow] = await db.select({ count: count() }).from(listingsTable);
  const [totalUsersRow] = await db.select({ count: count() }).from(usersTable);
  const [vipListingsRow] = await db
    .select({ count: count() })
    .from(listingsTable)
    .where(eq(listingsTable.listingType, "vip"));

  const activeCitiesRows = await db
    .selectDistinct({ city: listingsTable.city })
    .from(listingsTable);

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const [newTodayRow] = await db
    .select({ count: count() })
    .from(listingsTable)
    .where(sql`${listingsTable.createdAt} >= ${todayStart}`);

  const activeCategoriesRows = await db
    .selectDistinct({ category: listingsTable.category })
    .from(listingsTable);

  const stats = {
    totalListings: totalListingsRow?.count ?? 0,
    totalUsers: totalUsersRow?.count ?? 0,
    totalVipListings: vipListingsRow?.count ?? 0,
    activeCities: activeCitiesRows.length,
    newListingsToday: newTodayRow?.count ?? 0,
    activeCategories: activeCategoriesRows.length,
  };

  res.json(GetPlatformStatsResponse.parse(stats));
});

router.get("/stats/category-counts", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      categoryId: listingsTable.category,
      categoryName: listingsTable.category,
      count: count(),
    })
    .from(listingsTable)
    .groupBy(listingsTable.category)
    .orderBy(sql`count(*) DESC`);

  res.json(GetCategoryCountsResponse.parse(rows));
});

export default router;
