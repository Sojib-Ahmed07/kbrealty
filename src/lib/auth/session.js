// src/lib/auth/session.js
// Admin login sessions. The browser keeps a random token in an http-only cookie; the database keeps only its
// SHA-256 hash (admin_sessions), so a leaked database can't be used to log in.
//   • a session ends after 12 hours without activity, and always after 30 days
//   • logging out, changing the password or deactivating a user removes the sessions
import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt, lt } from "drizzle-orm";
import { db } from "@/db";
import { adminSessions, users } from "@/db/schema";
import { hasRole } from "./roles";
import { melbourneNow } from "@/lib/dates";

export const COOKIE = "kb_admin";
const IDLE_HOURS = 12;
const MAX_DAYS = 30;

const b64url = (bytes) => Buffer.from(bytes).toString("base64url");
async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Buffer.from(buf).toString("hex");
}

/** Melbourne wall-clock "YYYY-MM-DD HH:MM:SS" n hours from now (timestamps in this DB are Melbourne time). */
function melbourneIn(hours) {
  const d = new Date(Date.now() + hours * 3600_000);
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Australia/Melbourne",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(d)
      .map((x) => [x.type, x.value]),
  );
  return `${p.year}-${p.month}-${p.day} ${p.hour}:${p.minute}:${p.second}`;
}

export async function clientInfo() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for") ?? "").split(",")[0].trim() || h.get("x-real-ip") || "unknown";
  return { ip: ip.slice(0, 45), userAgent: (h.get("user-agent") ?? "").slice(0, 500) };
}

/** Log a user in: new session row + cookie. Call only from a server action. */
export async function createSession(userId) {
  const token = b64url(crypto.getRandomValues(new Uint8Array(32)));
  const { ip, userAgent } = await clientInfo();
  await db.insert(adminSessions).values({
    id: await sha256(token),
    userId,
    expiresAt: melbourneIn(IDLE_HOURS),
    ipAddress: ip,
    userAgent,
    createdAt: melbourneNow(),
  });
  // Old sessions of everyone: tidy up now and then.
  if (Math.random() < 0.1) await db.delete(adminSessions).where(lt(adminSessions.expiresAt, melbourneNow()));
  (await cookies()).set(COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_DAYS * 86400,
  });
}

/** The logged-in admin user ({ id, name, email, role }) or null. Cached per request. */
export const getCurrentUser = cache(async () => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || token.length > 100) return null;
  const id = await sha256(token);
  const now = melbourneNow();
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      expiresAt: adminSessions.expiresAt,
      createdAt: adminSessions.createdAt,
    })
    .from(adminSessions)
    .innerJoin(users, eq(users.id, adminSessions.userId))
    .where(and(eq(adminSessions.id, id), gt(adminSessions.expiresAt, now), eq(users.isActive, true)))
    .limit(1);
  if (!row) return null;
  if (row.createdAt && row.createdAt < melbourneIn(-24 * MAX_DAYS)) return null;
  // Still active: push the idle expiry forward (at most once every 10 minutes).
  if (row.expiresAt < melbourneIn(IDLE_HOURS - 1 / 6)) {
    await db.update(adminSessions).set({ expiresAt: melbourneIn(IDLE_HOURS) }).where(eq(adminSessions.id, id));
  }
  return { id: row.id, name: row.name, email: row.email, role: row.role };
});

/**
 * For admin pages: returns the user, or sends them to the login page / the dashboard.
 * @param {"viewer"|"admin"|"super_admin"} min lowest role allowed
 */
export async function requireUser(min = "viewer") {
  const user = await getCurrentUser();
  if (!user) redirect("/kb-admin");
  if (!hasRole(user.role, min)) redirect("/admin/dashboard?denied=1");
  return user;
}

/**
 * For admin server actions: returns { user } or { error } (never trust the page alone — actions can be called directly).
 */
export async function authorize(min = "admin") {
  const user = await getCurrentUser();
  if (!user) return { error: "Your session has ended. Please log in again." };
  if (!hasRole(user.role, min)) return { error: "You don't have permission to do this." };
  return { user };
}

/** Log out: remove this session and the cookie. */
export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) await db.delete(adminSessions).where(eq(adminSessions.id, await sha256(token)));
  jar.delete(COOKIE);
}

/** Remove every session of a user (password changed, user deactivated or deleted). Keeps `exceptCurrent` if asked. */
export async function endUserSessions(userId, { exceptCurrent = false } = {}) {
  let keep = null;
  if (exceptCurrent) {
    const token = (await cookies()).get(COOKIE)?.value;
    if (token) keep = await sha256(token);
  }
  const rows = await db.select({ id: adminSessions.id }).from(adminSessions).where(eq(adminSessions.userId, userId));
  for (const r of rows) if (r.id !== keep) await db.delete(adminSessions).where(eq(adminSessions.id, r.id));
}

export { melbourneIn };
