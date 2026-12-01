// src/lib/queries/listings.js
// Listing queries — same rules as the old PropertyController / SearchController.
//   listing(categoryId?, listingType?)  /buy/…, /rent/…, /property-list   (all properties, any status — like the old site)
//   filterSearch({...})                 /property-filter-search            (available + active only)
//   textSearch(q)                       /property-text-search              (available + active, best match first)
//   recentlySold()                      /recently-sold                     (active, sale, sold, newest first)
import "server-only";
import { cache } from "react";
import { and, count, desc, eq, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { listingColumns, listingOrder } from "./home";

const { properties, categories } = schema;

export const PAGE_SIZE = 6;
export const SOLD_PAGE_SIZE = 12;

/** "3" → 3; anything odd → 1 */
export function pageNumber(v) {
  const n = Number.parseInt(String(v ?? "1"), 10);
  return Number.isFinite(n) && n > 0 ? Math.min(n, 10_000) : 1;
}

async function paginate(where, orderBy, page, perPage) {
  const [rows, [{ total }]] = await Promise.all([
    db
      .select(listingColumns)
      .from(properties)
      .where(where)
      .orderBy(...orderBy)
      .limit(perPage)
      .offset((page - 1) * perPage),
    db.select({ total: count() }).from(properties).where(where),
  ]);
  return { rows, total, page, perPage, lastPage: Math.max(1, Math.ceil(total / perPage)) };
}

const available = () => and(eq(properties.isActive, true), eq(properties.status, "available"));

export const getCategoryBySlug = cache(async (slug) => {
  const [c] = await db.select().from(categories).where(eq(categories.slug, String(slug))).limit(1);
  return c ?? null;
});

export function listing({ categoryId = null, listingType = null, page = 1 }) {
  const where = and(
    categoryId ? eq(properties.categoryId, categoryId) : undefined,
    listingType ? eq(properties.listingType, listingType) : undefined,
  );
  return paginate(where, [listingOrder, desc(properties.id)], page, PAGE_SIZE);
}

/** @param {{ listingType: 'sale'|'rent', suburbId?: number|null, typeId?: number|null, bedrooms?: string|null, bathrooms?: string|null, page: number }} f */
export function filterSearch(f) {
  const where = and(
    available(),
    eq(properties.listingType, f.listingType),
    f.suburbId ? eq(properties.suburbId, f.suburbId) : undefined,
    f.typeId ? eq(properties.typeId, f.typeId) : undefined,
    f.bedrooms ? (f.bedrooms === "5+" ? gte(properties.bedrooms, 5) : eq(properties.bedrooms, Number(f.bedrooms))) : undefined,
    f.bathrooms ? (f.bathrooms === "4+" ? gte(properties.bathrooms, 4) : eq(properties.bathrooms, Number(f.bathrooms))) : undefined,
  );
  return paginate(where, [listingOrder, desc(properties.id)], f.page, PAGE_SIZE);
}

/** Every word must match (prefix match on the last word, so "melt" finds Melton) — like MySQL MATCH … 'q*'. */
export function textSearch(q, page) {
  const words = String(q)
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
    .slice(0, 10);
  if (!words.length) return Promise.resolve({ rows: [], total: 0, page: 1, perPage: PAGE_SIZE, lastPage: 1 });
  const tsq = words.map((w, i) => (i === words.length - 1 ? `${w}:*` : w)).join(" & ");
  const query = sql`to_tsquery('english', ${tsq})`;
  const where = and(available(), sql`${properties.search} @@ ${query}`);
  return paginate(where, [sql`ts_rank(${properties.search}, ${query}) desc`, listingOrder, desc(properties.id)], page, PAGE_SIZE);
}

export function recentlySold(page) {
  const where = and(eq(properties.isActive, true), eq(properties.listingType, "sale"), eq(properties.status, "sold"));
  return paginate(where, [desc(properties.createdAt), desc(properties.id)], page, SOLD_PAGE_SIZE);
}
