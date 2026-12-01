// src/lib/actions/admin/account.js
"use server";
// My Account: change your own name / email, and your password (any role may do this for themselves).
import { and, eq, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import { users } from "@/db/schema";
import { hashPassword, PASSWORD_MIN, verifyPassword } from "@/lib/auth/password";
import { authorize, endUserSessions } from "@/lib/auth/session";
import { denied, failure, validate } from "@/lib/admin/validate";
import { melbourneNow } from "@/lib/dates";

const profileSchema = z.object({
  name: z.string().trim().min(1, "The name field is required.").max(255, "The name may not be longer than 255 characters."),
  email: z.string().trim().toLowerCase().min(1, "The email field is required.").email("The email field must be a valid email address.").max(255),
});

export async function updateProfile(_prev, formData) {
  const { user, error } = await authorize("viewer");
  if (error) return denied(error);
  const v = validate(profileSchema, formData);
  if (v.state) return v.state;
  const taken = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(sql`lower(${users.email})`, v.data.email), ne(users.id, user.id)))
    .limit(1);
  if (taken.length) return failure({ email: "The email has already been taken." }, Object.fromEntries(formData));
  await db.update(users).set({ ...v.data, updatedAt: melbourneNow(), updatedBy: user.id }).where(eq(users.id, user.id));
  revalidatePath("/admin", "layout");
  return { ok: true, message: "Your profile has been saved." };
}

const passwordSchema = z
  .object({
    current_password: z.string().min(1, "Please enter your current password."),
    password: z.string().min(PASSWORD_MIN, `The new password must be at least ${PASSWORD_MIN} characters.`).max(200),
    password_confirmation: z.string(),
  })
  .refine((d) => d.password === d.password_confirmation, {
    path: ["password_confirmation"],
    message: "The new password and its confirmation don't match.",
  });

export async function changePassword(_prev, formData) {
  const { user, error } = await authorize("viewer");
  if (error) return denied(error);
  const v = validate(passwordSchema, formData);
  if (v.state) return v.state;
  const [row] = await db.select({ password: users.password }).from(users).where(eq(users.id, user.id)).limit(1);
  if (!(await verifyPassword(v.data.current_password, row?.password))) {
    return failure({ current_password: "Your current password is not correct." });
  }
  await db
    .update(users)
    .set({ password: await hashPassword(v.data.password), updatedAt: melbourneNow(), updatedBy: user.id })
    .where(eq(users.id, user.id));
  await endUserSessions(user.id, { exceptCurrent: true }); // log out other devices
  return { ok: true, message: "Your password has been changed. Other devices have been logged out." };
}
