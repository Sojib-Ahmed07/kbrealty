// src/lib/actions/admin/users.js
"use server";
// Admin users (new — the old site had no screen for this). Super admins only. Safety rules:
//   • you can't delete or deactivate yourself, or lower your own role
//   • there is always at least one active super admin
//   • deactivating a user or changing their password logs them out everywhere
import { and, count, eq, ne, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, PASSWORD_MIN } from "@/lib/auth/password";
import { ROLES } from "@/lib/auth/roles";
import { authorize, endUserSessions } from "@/lib/auth/session";
import { denied, failure, readForm, validate } from "@/lib/admin/validate";
import { melbourneNow } from "@/lib/dates";

const base = {
  name: z.string().trim().min(1, "The name field is required.").max(255, "The name may not be longer than 255 characters."),
  email: z.string().trim().toLowerCase().min(1, "The email field is required.").email("The email field must be a valid email address.").max(255),
  role: z.enum(ROLES, { message: "Please choose a role." }),
  is_active: z.preprocess((v) => v === "1" || v === "on", z.boolean()),
};
const pw = (required) =>
  z
    .string()
    .transform((s) => s ?? "")
    .refine((s) => (required ? s.length >= PASSWORD_MIN : s === "" || s.length >= PASSWORD_MIN), {
      message: `The password must be at least ${PASSWORD_MIN} characters.`,
    });
const schemaFor = (creating) =>
  z
    .object({ ...base, password: pw(creating), password_confirmation: z.string().optional().default("") })
    .refine((d) => d.password === d.password_confirmation, {
      path: ["password_confirmation"],
      message: "The password and its confirmation don't match.",
    });

async function emailTaken(email, exceptId) {
  const where = exceptId
    ? and(eq(sql`lower(${users.email})`, email), ne(users.id, exceptId))
    : eq(sql`lower(${users.email})`, email);
  return (await db.select({ id: users.id }).from(users).where(where).limit(1)).length > 0;
}

/** zod errors + "email taken", all at once (like Laravel) */
async function check(schema, formData, exceptId) {
  const v = validate(schema, formData, { is_active: formData.get("is_active") ?? "" });
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const taken = /^[^@\s]+@[^@\s]+$/.test(email) && (await emailTaken(email, exceptId));
  if (!v.state && !taken) return v;
  const errors = { ...(v.state?.errors ?? {}) };
  if (taken && !errors.email) errors.email = "The email has already been taken.";
  return { state: failure(errors, readForm(formData)) };
}

async function otherActiveSuperAdmins(exceptId) {
  const [r] = await db
    .select({ n: count() })
    .from(users)
    .where(and(eq(users.role, "super_admin"), eq(users.isActive, true), ne(users.id, exceptId)));
  return r?.n ?? 0;
}

export async function createUser(_prev, formData) {
  const { user, error } = await authorize("super_admin");
  if (error) return denied(error);
  const v = await check(schemaFor(true), formData);
  if (v.state) return v.state;
  const now = melbourneNow();
  await db.insert(users).values({
    name: v.data.name,
    email: v.data.email,
    role: v.data.role,
    isActive: v.data.is_active,
    password: await hashPassword(v.data.password),
    createdAt: now,
    updatedAt: now,
    createdBy: user.id,
  });
  revalidatePath("/admin/users");
  redirect("/admin/users?ok=created");
}

export async function updateUser(id, _prev, formData) {
  const { user, error } = await authorize("super_admin");
  if (error) return denied(error);
  const v = await check(schemaFor(false), formData, id);
  if (v.state) return v.state;
  const raw = readForm(formData);
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return denied("This user no longer exists.");
  if (id === user.id && v.data.role !== target.role) return failure({ role: "You can't change your own role." }, raw);
  if (id === user.id && !v.data.is_active) return failure({ is_active: "You can't deactivate yourself." }, raw);
  const losesSuper = target.role === "super_admin" && target.isActive && (v.data.role !== "super_admin" || !v.data.is_active);
  if (losesSuper && (await otherActiveSuperAdmins(id)) === 0) {
    return failure({ role: "There must always be at least one active Super Admin." }, raw);
  }
  const set = {
    name: v.data.name,
    email: v.data.email,
    role: v.data.role,
    isActive: v.data.is_active,
    updatedAt: melbourneNow(),
    updatedBy: user.id,
  };
  if (v.data.password) set.password = await hashPassword(v.data.password);
  await db.update(users).set(set).where(eq(users.id, id));
  if (!v.data.is_active || (v.data.password && id !== user.id)) await endUserSessions(id);
  else if (v.data.password) await endUserSessions(id, { exceptCurrent: true });
  revalidatePath("/admin/users");
  redirect("/admin/users?ok=saved");
}

export async function deleteUser(id) {
  const { user, error } = await authorize("super_admin");
  if (error) return { ok: false, message: error };
  if (id === user.id) return { ok: false, message: "You can't delete yourself." };
  const [target] = await db.select().from(users).where(eq(users.id, id)).limit(1);
  if (!target) return { ok: true };
  if (target.role === "super_admin" && target.isActive && (await otherActiveSuperAdmins(id)) === 0) {
    return { ok: false, message: "There must always be at least one active Super Admin." };
  }
  await db.delete(users).where(eq(users.id, id)); // their sessions go with them (foreign key cascade)
  revalidatePath("/admin/users");
  return { ok: true };
}
