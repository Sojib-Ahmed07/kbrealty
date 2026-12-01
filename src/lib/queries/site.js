// src/lib/queries/site.js
// Data every page needs (header, mobile menu, footer, CTA, search bar). Same as the old GlobalViewServiceProvider.
import "server-only";
import { cache } from "react";
import { asc } from "drizzle-orm";
import { db, schema } from "@/db";

const { companies, categories, types, footerCtas, settings } = schema;

export const getSiteData = cache(async () => {
  const [company, cats, typeList, cta] = await Promise.all([
    db.select().from(companies).limit(1),
    db.select().from(categories).orderBy(asc(categories.id)),
    db.select({ id: types.id, name: types.name }).from(types).orderBy(asc(types.id)),
    db.select().from(footerCtas).limit(1),
  ]);
  return { company: company[0] ?? null, categories: cats, types: typeList, cta: cta[0] ?? null };
});

/** All rows of the settings table as { key: value }. */
export const getSettings = cache(async () => {
  const rows = await db.select({ key: settings.key, value: settings.value }).from(settings);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
});
