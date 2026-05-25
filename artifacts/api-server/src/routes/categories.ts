import { Router, type IRouter } from "express";
import { count, eq } from "drizzle-orm";
import { db, listingsTable, homepageConfigTable } from "@workspace/db";
import { GetCategoriesResponse } from "@workspace/api-zod";

void eq;

const router: IRouter = Router();

const CATEGORIES = [
  {
    id: "real-estate",
    name: "Real Estate",
    nameGe: "უძრავი ქონება",
    icon: "home",
    subcategories: [
      { id: "apartments", name: "Apartments", nameGe: "ბინები" },
      { id: "houses", name: "Houses", nameGe: "სახლები" },
      { id: "daily-rentals", name: "Daily Rentals", nameGe: "დღიურად" },
      { id: "offices", name: "Offices", nameGe: "ოფისები" },
      { id: "land", name: "Land Plots", nameGe: "მიწები" },
    ],
  },
  {
    id: "vehicles",
    name: "Vehicles",
    nameGe: "ავტომობილები",
    icon: "car",
    subcategories: [
      { id: "cars", name: "Cars", nameGe: "მანქანები" },
      { id: "motorcycles", name: "Motorcycles", nameGe: "მოტო" },
      { id: "rentals", name: "Rentals", nameGe: "გაქირავება" },
      { id: "auto-parts", name: "Auto Parts", nameGe: "ნაწილები" },
    ],
  },
  {
    id: "jobs",
    name: "Jobs",
    nameGe: "სამუშაო",
    icon: "briefcase",
    subcategories: [
      { id: "openings", name: "Job Openings", nameGe: "ვაკანსიები" },
      { id: "cvs", name: "Resumes / CVs", nameGe: "CV" },
      { id: "freelance", name: "Freelance", nameGe: "freelance" },
    ],
  },
  {
    id: "services",
    name: "Services",
    nameGe: "სერვისები",
    icon: "wrench",
    subcategories: [
      { id: "electrician", name: "Electrician", nameGe: "ელექტრიკი" },
      { id: "plumbing", name: "Plumbing", nameGe: "სანტექნიკა" },
      { id: "renovation", name: "Renovation", nameGe: "რემონტი" },
      { id: "design", name: "Design", nameGe: "დიზაინი" },
      { id: "programming", name: "Programming", nameGe: "პროგრამირება" },
    ],
  },
  {
    id: "electronics",
    name: "Tech & Electronics",
    nameGe: "ტექნიკა",
    icon: "smartphone",
    subcategories: [
      { id: "iphone", name: "iPhone", nameGe: "iPhone" },
      { id: "laptops", name: "Laptops", nameGe: "ლეპტოპი" },
      { id: "gaming-devices", name: "Gaming Devices", nameGe: "Gaming" },
      { id: "cameras", name: "Cameras", nameGe: "კამერები" },
    ],
  },
  {
    id: "clothing",
    name: "Clothing & Fashion",
    nameGe: "ტანსაცმელი",
    icon: "shirt",
    subcategories: [
      { id: "brands", name: "Brands", nameGe: "ბრენდები" },
      { id: "shoes", name: "Shoes", nameGe: "ფეხსაცმელი" },
      { id: "accessories", name: "Accessories", nameGe: "აქსესუარები" },
    ],
  },
  {
    id: "furniture",
    name: "Furniture",
    nameGe: "ავეჯი",
    icon: "armchair",
    subcategories: [
      { id: "sofa", name: "Sofa", nameGe: "დივანი" },
      { id: "bed", name: "Bed", nameGe: "საწოლი" },
      { id: "table", name: "Table", nameGe: "მაგიდა" },
    ],
  },
  {
    id: "pets",
    name: "Pets",
    nameGe: "ცხოველები",
    icon: "paw-print",
    subcategories: [
      { id: "dogs", name: "Dogs", nameGe: "ძაღლები" },
      { id: "cats", name: "Cats", nameGe: "კატები" },
      { id: "pet-accessories", name: "Pet Accessories", nameGe: "აქსესუარები" },
    ],
  },
  {
    id: "kids",
    name: "Kids & Baby",
    nameGe: "საბავშვო",
    icon: "baby",
    subcategories: [
      { id: "toys", name: "Toys", nameGe: "სათამაშოები" },
      { id: "strollers", name: "Strollers", nameGe: "ეტლები" },
    ],
  },
  {
    id: "beauty",
    name: "Beauty & Wellness",
    nameGe: "სილამაზე",
    icon: "sparkles",
    subcategories: [
      { id: "cosmetics", name: "Cosmetics", nameGe: "კოსმეტიკა" },
      { id: "salons", name: "Salons", nameGe: "სალონები" },
    ],
  },
  {
    id: "food",
    name: "Food & Catering",
    nameGe: "საკვები",
    icon: "utensils",
    subcategories: [
      { id: "delivery", name: "Delivery", nameGe: "Delivery" },
      { id: "restaurants", name: "Restaurants", nameGe: "რესტორნები" },
    ],
  },
  {
    id: "gaming",
    name: "Gaming",
    nameGe: "Gaming",
    icon: "gamepad-2",
    subcategories: [
      { id: "ps5", name: "PS5", nameGe: "PS5" },
      { id: "gaming-pc", name: "Gaming PC", nameGe: "Gaming PC" },
      { id: "gaming-accounts", name: "Gaming Accounts", nameGe: "Gaming Accounts" },
    ],
  },
];

router.get("/categories", async (_req, res): Promise<void> => {
  const counts = await db
    .select({ category: listingsTable.category, count: count() })
    .from(listingsTable)
    .groupBy(listingsTable.category);

  const countMap: Record<string, number> = {};
  for (const row of counts) {
    countMap[row.category] = row.count;
  }

  const categoriesWithCounts = CATEGORIES.map((cat) => ({
    ...cat,
    listingCount: countMap[cat.id] ?? 0,
  }));

  // Honor admin-saved display order if it exists. Unknown / missing ids fall back to the
  // original CATEGORIES order so newly-added hardcoded categories never disappear.
  const [orderRow] = await db
    .select()
    .from(homepageConfigTable)
    .where(eq(homepageConfigTable.key, "category_order"));
  const savedOrder = (orderRow?.value as { order?: string[] } | null)?.order;
  if (savedOrder && savedOrder.length > 0) {
    const rank = new Map<string, number>();
    savedOrder.forEach((id, i) => rank.set(id, i));
    categoriesWithCounts.sort((a, b) => {
      const ai = rank.has(a.id) ? rank.get(a.id)! : Number.MAX_SAFE_INTEGER;
      const bi = rank.has(b.id) ? rank.get(b.id)! : Number.MAX_SAFE_INTEGER;
      return ai - bi;
    });
  }

  res.json(GetCategoriesResponse.parse(categoriesWithCounts));
});

export default router;
