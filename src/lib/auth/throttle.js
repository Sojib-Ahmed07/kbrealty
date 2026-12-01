// src/lib/auth/throttle.js
// "Too many login attempts" lock, like Laravel's: 5 failed tries a minute per email + IP, and 20 a minute per IP.
import "server-only";
import { eq, lt, sql } from "drizzle-orm";
import { db } from "@/db";
import { adminLoginAttempts } from "@/db/schema";
import { melbourneNow } from "@/lib/dates";
import { melbourneIn } from "./session";

const RULES = [
  { key: (email, ip) => `${email}|${ip}`, max: 5 },
  { key: (_email, ip) => `ip|${ip}`, max: 20 },
];
const WINDOW_SECONDS = 60;

const secondsLeft = (resetAt) => {
  // both are Melbourne wall-clock strings; compare as if UTC (same offset on both sides)
  const ms = Date.parse(resetAt.replace(" ", "T").slice(0, 19) + "Z") - Date.parse(melbourneNow().replace(" ", "T") + "Z");
  return Math.max(1, Math.ceil(ms / 1000));
};

/** null when allowed, else the number of seconds to wait */
export async function lockedFor(email, ip) {
  const now = melbourneNow();
  for (const r of RULES) {
    const [row] = await db.select().from(adminLoginAttempts).where(eq(adminLoginAttempts.key, r.key(email, ip))).limit(1);
    if (row && row.resetAt > now && row.attempts >= r.max) return secondsLeft(row.resetAt);
  }
  return null;
}

export async function recordFailure(email, ip) {
  const now = melbourneNow();
  const reset = melbourneIn(WINDOW_SECONDS / 3600);
  for (const r of RULES) {
    await db
      .insert(adminLoginAttempts)
      .values({ key: r.key(email, ip), attempts: 1, resetAt: reset })
      .onConflictDoUpdate({
        target: adminLoginAttempts.key,
        set: {
          attempts: sql`case when ${adminLoginAttempts.resetAt} > ${now} then ${adminLoginAttempts.attempts} + 1 else 1 end`,
          resetAt: sql`case when ${adminLoginAttempts.resetAt} > ${now} then ${adminLoginAttempts.resetAt} else ${reset}::timestamp end`,
        },
      });
  }
  if (Math.random() < 0.1) await db.delete(adminLoginAttempts).where(lt(adminLoginAttempts.resetAt, now));
}

export async function clearFailures(email, ip) {
  await db.delete(adminLoginAttempts).where(eq(adminLoginAttempts.key, RULES[0].key(email, ip)));
}
