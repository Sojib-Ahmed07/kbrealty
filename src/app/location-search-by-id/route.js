// src/app/location-search-by-id/route.js
// GET /location-search-by-id?id=5 → { id, name, state_code, postcode } or []. Fills the suburb box after a search.
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

const { suburbs } = schema;

export async function GET(request) {
  const id = Number(new URL(request.url).searchParams.get("id"));
  if (!Number.isInteger(id) || id <= 0) return Response.json([]);
  try {
    const [row] = await db
      .select({ id: suburbs.id, name: suburbs.name, state_code: suburbs.stateCode, postcode: suburbs.postcode })
      .from(suburbs)
      .where(eq(suburbs.id, id))
      .limit(1);
    return Response.json(row ?? null, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
  } catch (err) {
    console.error("[location-search-by-id]", err);
    return Response.json(null, { status: 500 });
  }
}
