// src/lib/actions/auth.js
"use server";
// Log out (old: POST /logout) → back to the login page.
import { redirect } from "next/navigation";
import { destroySession } from "@/lib/auth/session";

export async function logout() {
  await destroySession();
  redirect("/kb-admin");
}
