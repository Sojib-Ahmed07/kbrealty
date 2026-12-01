// src/app/kb-admin/actions.js
"use server";
// Admin login (old: POST /kb-login with LoginRequest). Same messages as Laravel.
import { redirect } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { verifyPassword } from "@/lib/auth/password";
import { clientInfo, createSession } from "@/lib/auth/session";
import { clearFailures, lockedFor, recordFailure } from "@/lib/auth/throttle";

const schema = z.object({
  email: z.string().trim().min(1, "The email field is required.").email("The email field must be a valid email address."),
  password: z.string().min(1, "The password field is required."),
});

/** where to go after login: only admin pages */
const safeNext = (v) => (typeof v === "string" && /^\/admin(\/[\w\-/?=&%.]*)?$/.test(v) ? v : "/admin/dashboard");

export async function login(_prev, formData) {
  const parsed = schema.safeParse({ email: formData.get("email") ?? "", password: formData.get("password") ?? "" });
  const email = String(formData.get("email") ?? "").trim();
  if (!parsed.success) return { error: parsed.error.issues[0].message, email };

  const key = parsed.data.email.toLowerCase();
  const { ip } = await clientInfo();
  const wait = await lockedFor(key, ip);
  if (wait) return { error: `Too many login attempts. Please try again in ${wait} seconds.`, email };

  const [user] = await db
    .select({ id: users.id, password: users.password, isActive: users.isActive })
    .from(users)
    .where(eq(sql`lower(${users.email})`, key))
    .limit(1);
  const ok = await verifyPassword(parsed.data.password, user?.password);
  if (!ok || !user.isActive) {
    await recordFailure(key, ip);
    return { error: "These credentials do not match our records.", email };
  }
  await clearFailures(key, ip);
  await createSession(user.id);
  redirect(safeNext(formData.get("next")));
}
