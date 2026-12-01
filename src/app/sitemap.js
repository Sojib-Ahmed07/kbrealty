// src/app/sitemap.js
// /sitemap.xml — every public page plus every active property (rebuilt hourly).
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const revalidate = 3600;

const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export default async function sitemap() {
  const { properties, categories } = schema;
  const [props, cats] = await Promise.all([
    db
      .select({ slug: properties.slug, updatedAt: properties.updatedAt, status: properties.status })
      .from(properties)
      .where(eq(properties.isActive, true))
      .orderBy(desc(properties.id)),
    db.select({ slug: categories.slug }).from(categories),
  ]);
  const page = (path, priority = 0.6, changeFrequency = "weekly") => ({ url: SITE + path, changeFrequency, priority });
  return [
    page("/", 1, "daily"),
    page("/property-list", 0.9, "daily"),
    ...cats.flatMap((c) => [page(`/buy/${c.slug}`, 0.8, "daily"), page(`/rent/${c.slug}`, 0.8, "daily")]),
    page("/recently-sold", 0.6),
    page("/inspection-times", 0.6, "daily"),
    page("/auction-times", 0.6, "daily"),
    page("/about-us", 0.6, "monthly"),
    page("/contact-us", 0.6, "monthly"),
    page("/selling-with-kb", 0.5, "monthly"),
    page("/leasing-with-kb", 0.5, "monthly"),
    page("/request-an-appraisal", 0.7, "monthly"),
    page("/maintenance-request", 0.4, "yearly"),
    ...props.map((p) => ({
      url: `${SITE}/property/${p.slug}`,
      lastModified: p.updatedAt ? String(p.updatedAt).replace(" ", "T") + "+10:00" : undefined,
      changeFrequency: p.status === "available" ? "daily" : "monthly",
      priority: p.status === "available" ? 0.8 : 0.4,
    })),
  ];
}
