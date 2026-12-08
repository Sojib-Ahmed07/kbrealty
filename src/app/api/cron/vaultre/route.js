// src/app/api/cron/vaultre/route.js
// Runs the VaultRE sync (old: Laravel scheduler every 30 minutes). Called by a scheduler with the secret:
//   Authorization: Bearer <CRON_SECRET>     (Vercel Cron sends this header itself)
//   or ?secret=<CRON_SECRET>                (for cron-job.org / GitHub Actions)
// Also pings Supabase Storage (3D tours) so the free project is not paused for inactivity.
import { revalidatePath } from "next/cache";
import { syncVaultRe } from "@/lib/vaultre/sync";
import { keepAlive } from "@/lib/model-storage";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  const url = new URL(request.url);
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? url.searchParams.get("secret");
  if (!secret || given !== secret) return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  // keeps the free Supabase project (3D tour files) awake: free projects pause after 7 days without activity
  const storage = keepAlive();
  const log = await syncVaultRe();
  await storage;
  if (log.status !== "skipped" && (log.propertiesCreated || log.propertiesUpdated)) revalidatePath("/", "layout");
  return Response.json({ ok: log.status !== "failed", ...log });
}