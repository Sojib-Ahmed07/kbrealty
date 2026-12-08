// src/app/api/health/route.js
// GET /api/health → { ok, db, counts } — quick check that Neon is reachable and the import worked.
// counts.models3d = rows in property_models (3D tours); an error here means `npm run db:push` wasn't run yet.
import { sql } from "drizzle-orm";
import { db } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const r = await db.execute(sql`
      select
        (select count(*) from properties)::int as properties,
        (select count(*) from property_images)::int as images,
        (select count(*) from employees)::int as team,
        (select count(*) from suburbs)::int as suburbs,
        (select count(*) from property_models)::int as models3d
    `);
    return Response.json({ ok: true, db: true, counts: r.rows[0] });
  } catch (err) {
    console.error("[health]", err);
    return Response.json({ ok: false, db: false, error: String(err?.message || err) }, { status: 500 });
  }
}