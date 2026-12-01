// src/app/search-locations/route.js
// GET /search-locations?query=melt → [{ id, name, state_code, postcode }] (max 10). Used by the search bar.
// Old site: MySQL MATCH(name, city, state_code, state_name, postcode) AGAINST('melt*' IN BOOLEAN MODE).
// Here: the suburbs.search full-text column with prefix matching on every word ("melton sou" → melton:* & sou:*).
import { sql } from "drizzle-orm";
import { db, schema } from "@/db";

const { suburbs } = schema;

export async function GET(request) {
  const query = (new URL(request.url).searchParams.get("query") || "").slice(0, 100);
  const words = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
    .slice(0, 6);
  if (!words.length) return Response.json([]);
  const tsq = words.map((w) => `${w}:*`).join(" & ");
  try {
    const rows = await db
      .select({ id: suburbs.id, name: suburbs.name, state_code: suburbs.stateCode, postcode: suburbs.postcode })
      .from(suburbs)
      .where(sql`${suburbs.search} @@ to_tsquery('simple', ${tsq})`)
      .orderBy(sql`(lower(${suburbs.name}) like ${words[0] + "%"}) desc`, suburbs.name)
      .limit(10);
    return Response.json(rows, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (err) {
    console.error("[search-locations]", err);
    return Response.json([], { status: 500 });
  }
}
