// src/lib/actions/admin/inbox.js
"use server";
// Status / notes, read ↔ unread and delete for the request inboxes (old update / toggleRead / destroy).
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import { authorize } from "@/lib/auth/session";
import { INBOXES, STATUSES } from "@/lib/admin/inbox";

async function pick(kind, id) {
  const { error } = await authorize("admin");
  const box = INBOXES[kind];
  if (error || !box) return { error: error ?? "Unknown inbox." };
  const [row] = await db.select({ id: box.table.id }).from(box.table).where(eq(box.table.id, Number(id))).limit(1);
  return row ? { box, row } : { error: "This request no longer exists." };
}

export async function updateRequest(kind, id, _prev, formData) {
  const p = await pick(kind, id);
  if (p.error) return { ok: false, message: p.error };
  const status = String(formData.get("status") ?? "");
  if (!STATUSES.includes(status)) return { ok: false, message: "The selected status is invalid." };
  const notes = String(formData.get("notes") ?? "").trim() || null;
  await db.update(p.box.table).set({ status, notes }).where(eq(p.box.table.id, p.row.id));
  revalidatePath("/admin", "layout");
  redirect(`/admin/${kind}/${p.row.id}?ok=updated`);
}

export async function toggleRead(kind, id, isRead, from) {
  const p = await pick(kind, id);
  if (p.error) return { ok: false, message: p.error };
  await db.update(p.box.table).set({ isRead: Boolean(isRead) }).where(eq(p.box.table.id, p.row.id));
  revalidatePath("/admin", "layout");
  // back to the list after "Mark as Unread" — reopening the request would mark it read again
  redirect(from === "list" || !isRead ? `/admin/${kind}?ok=read` : `/admin/${kind}/${p.row.id}?ok=read`);
}

export async function deleteRequest(kind, id) {
  const p = await pick(kind, id);
  if (p.error) return { ok: false, message: p.error };
  await db.delete(p.box.table).where(eq(p.box.table.id, p.row.id));
  revalidatePath("/admin", "layout");
  redirect(`/admin/${kind}?ok=deleted`);
}
