// src/app/api/cron/vaultre/route.js
// Runs the VaultRE sync (old: Laravel scheduler every 30 minutes). Called by a scheduler with the secret:
//   Authorization: Bearer <CRON_SECRET>     (Vercel Cron sends this header itself)
//   or ?secret=<CRON_SECRET>                (for cron-job.org / GitHub Actions)
import { revalidatePath } from "next/cache";
import { syncVaultRe } from "@/lib/vaultre/sync";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  const url = new URL(request.url);
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? url.searchParams.get("secret");
  if (!secret || given !== secret) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  const log = await syncVaultRe();
  if (log.status !== "skipped" && (log.propertiesCreated || log.propertiesUpdated)) revalidatePath("/", "layout");
  return Response.json({ ok: log.status !== "failed", ...log });
}
