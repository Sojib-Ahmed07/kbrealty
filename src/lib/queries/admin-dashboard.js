// src/lib/queries/admin-dashboard.js
// The four dashboard numbers (old dashboard.blade.php had them typed in: 156 / 98 / 58 / 42).
import "server-only";
import { count, sql } from "drizzle-orm";
import { db } from "@/db";
import { properties, propertyInquiries } from "@/db/schema";

export async function getDashboard() {
  const [[p], [q]] = await Promise.all([
    db
      .select({
        total: count(),
        sale: sql`count(*) filter (where ${properties.listingType} = 'sale')`.mapWith(Number),
        rent: sql`count(*) filter (where ${properties.listingType} = 'rent')`.mapWith(Number),
      })
      .from(properties),
    db.select({ n: count() }).from(propertyInquiries),
  ]);
  return { total: p?.total ?? 0, sale: p?.sale ?? 0, rent: p?.rent ?? 0, inquiries: q?.n ?? 0 };
}
