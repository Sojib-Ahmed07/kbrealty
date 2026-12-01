// src/lib/actions/admin/resource.js
"use server";
// Save / delete for every page in src/lib/admin/resources.jsx. Same rules and messages as the old controllers,
// pictures go through src/lib/storage.js (the replaced picture is removed), and every save refreshes the website.
import { and, count, eq, inArray, ne, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import * as t from "@/db/schema";
import { authorize } from "@/lib/auth/session";
import { byKey } from "@/lib/admin/resources";
import { checkRules } from "@/lib/admin/rules";
import { saveUpload, deleteUpload } from "@/lib/storage";
import { melbourneNow } from "@/lib/dates";

const camel = (s) => s.replace(/_(\w)/g, (_, c) => c.toUpperCase());
const slugify = (s) =>
  String(s)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-");
const keepValues = (formData) => {
  const v = {};
  for (const [k, val] of formData.entries()) if (typeof val === "string" && !k.startsWith("$ACTION")) v[k] = val;
  return v;
};
const cols = (res, field) => {
  const u = res.uploads?.[field] ?? {};
  return { path: u.path ?? `${camel(field)}Path`, cdn: u.cdn ?? `${camel(field)}Cdn` };
};

async function getSettings(keys) {
  const rows = await db.select().from(t.settings).where(inArray(t.settings.key, keys));
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
async function setSetting(key, value) {
  const now = melbourneNow();
  await db
    .insert(t.settings)
    .values({ key, value, createdAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: t.settings.key, set: { value, updatedAt: now } });
}

/** the row being edited (single pages: the first row) */
async function current(res, id) {
  if (res.single === true) return (await db.select().from(res.table).orderBy(res.table.id).limit(1))[0] ?? null;
  if (id) return (await db.select().from(res.table).where(eq(res.table.id, id)).limit(1))[0] ?? null;
  return null;
}

/**
 * Bound per page: saveResource.bind(null, key, id) → (prevState, formData)
 */
export async function saveResource(key, id, _prev, formData) {
  const { user, error } = await authorize("admin");
  if (error) return { ok: false, errors: {}, message: error };
  const res = byKey(key);
  if (!res) return { ok: false, errors: {}, message: "Unknown page." };

  // ---- pages kept as JSON in settings (Selling / Leasing with KB, offices) ----
  if (res.single?.json) {
    const { data, errors } = await checkRules(res.rules, formData);
    if (Object.keys(errors).length) return { ok: false, errors, values: keepValues(formData) };
    await setSetting(res.single.json, JSON.stringify(res.fromData(data)));
    revalidatePath("/", "layout");
    redirect(`${res.base}?ok=saved`);
  }

  // ---- banner pages (settings) ----
  if (res.single?.settings) {
    const { data, errors } = await checkRules(res.rules, formData);
    if (Object.keys(errors).length) return { ok: false, errors, values: keepValues(formData) };
    const p = res.single.settings;
    const old = await getSettings([`${p}_path`]);
    await setSetting(`${p}_title`, data.title ?? "");
    if (data.image) {
      const up = await saveUpload(data.image, res.uploads.image.folder);
      await setSetting(`${p}_path`, up.path);
      await setSetting(`${p}_cdn`, up.cdn);
      await deleteUpload(old[`${p}_path`]);
    }
    revalidatePath("/", "layout");
    redirect(`${res.base}?ok=saved`);
  }

  const row = await current(res, id);
  if (id && !row) return { ok: false, errors: {}, message: "This item no longer exists." };

  // image required only when adding (or when the row has no image yet)
  let rules = res.rules;
  if (row && res.imageOptionalOnEdit) {
    rules = Object.fromEntries(Object.entries(rules).map(([k, v]) => [k, v.replace("required|image", "nullable|image")]));
  }
  const { data, errors } = await checkRules(rules, formData);

  // exists:/unique: checks, like Laravel
  for (const [name, r] of Object.entries(rules)) {
    if (errors[name] || data[name] == null) continue;
    const ex = /exists:(\w+),id/.exec(r);
    if (ex) {
      const table = t[camel(ex[1])];
      const [hit] = await db.select({ id: table.id }).from(table).where(eq(table.id, Number(data[name]))).limit(1);
      if (!hit) errors[name] = `The selected ${name.replace(/_/g, " ")} is invalid.`;
    }
  }
  for (const name of res.unique ?? []) {
    if (errors[name] || data[name] == null || data[name] === "") continue;
    const column = res.table[camel(name)];
    const where = row ? and(eq(column, data[name]), ne(res.table.id, row.id)) : eq(column, data[name]);
    const [dup] = await db.select({ id: res.table.id }).from(res.table).where(where).limit(1);
    if (dup) errors[name] = `The ${name.replace(/_/g, " ")} has already been taken.`;
  }
  if (Object.keys(errors).length) return { ok: false, errors, values: keepValues(formData) };

  // ---- build the row ----
  const set = {};
  const replaced = [];
  for (const [name, value] of Object.entries(data)) {
    if (res.notColumns?.includes(name)) continue;
    if (res.uploads?.[name]) {
      if (!value) continue;
      const up = await saveUpload(value, res.uploads[name].folder);
      const c = cols(res, name);
      set[c.path] = up.path;
      set[c.cdn] = up.cdn;
      if (row?.[c.path]) replaced.push(row[c.path]);
      continue;
    }
    let v = value;
    if (name === "sort_order" && v == null) v = 0;
    if (name.endsWith("_id") && v != null) v = Number(v);
    set[camel(name)] = v;
  }
  if (res.slugFrom && set[camel(res.slugFrom)]) set.slug = slugify(set[camel(res.slugFrom)]);
  if (res.key === "property") set.slug = await uniqueSlug(set.title, row?.id);
  const now = melbourneNow();
  if ("updatedAt" in res.table) set.updatedAt = now;
  if ("updatedBy" in res.table) set.updatedBy = user.id;

  let savedId = row?.id;
  if (row) {
    await db.update(res.table).set(set).where(eq(res.table.id, row.id));
  } else {
    if ("createdAt" in res.table) set.createdAt = now;
    if ("createdBy" in res.table) set.createdBy = user.id;
    [{ id: savedId }] = await db.insert(res.table).values(set).returning({ id: res.table.id });
  }
  for (const p of replaced) await deleteUpload(p);

  revalidatePath("/", "layout");
  if (res.key === "property") {
    await setFeatured(savedId, data.is_featured);
    redirect(`/admin/property/${savedId}?ok=${row ? "details" : "created"}`);
  }
  if (res.single) redirect(`${res.base}?ok=saved`);
  redirect(`${res.back ?? res.base}?ok=${row ? "saved" : "created"}&r=${res.key}`);
}

export async function deleteResource(key, id) {
  const { error } = await authorize("admin");
  if (error) return { ok: false, message: error };
  const res = byKey(key);
  const row = await current(res, Number(id));
  if (!row) return { ok: true };
  try {
    await db.delete(res.table).where(eq(res.table.id, row.id));
  } catch {
    return { ok: false, message: "This item is still used somewhere else, so it can't be deleted." };
  }
  for (const f of Object.keys(res.uploads ?? {})) await deleteUpload(row[cols(res, f).path]);
  revalidatePath("/", "layout");
  redirect(`${res.back ?? res.base}?ok=deleted&r=${res.key}`);
}

/** rows count — old create pages pre-fill "Display Order" with count + 1 */
export async function nextOrder(table) {
  const [r] = await db.select({ n: count() }).from(table);
  return (r?.n ?? 0) + 1;
}

/** like the old Property model: slug from the title, "-1", "-2"… when taken */
async function uniqueSlug(title, exceptId) {
  const base = slugify(title) || "property";
  for (let i = 0; ; i++) {
    const slug = i ? `${base}-${i}` : base;
    const where = exceptId ? and(eq(t.properties.slug, slug), ne(t.properties.id, exceptId)) : eq(t.properties.slug, slug);
    const [hit] = await db.select({ id: t.properties.id }).from(t.properties).where(where).limit(1);
    if (!hit) return slug;
  }
}

/** "Featured" switch → a row in featured_properties (old: added at the end of the list) */
async function setFeatured(propertyId, on) {
  const [hit] = await db.select().from(t.featuredProperties).where(eq(t.featuredProperties.propertyId, propertyId)).limit(1);
  if (on && !hit) {
    const [{ n }] = await db.select({ n: sql`coalesce(max(${t.featuredProperties.sortOrder}), 0)`.mapWith(Number) }).from(t.featuredProperties);
    await db.insert(t.featuredProperties).values({ propertyId, sortOrder: n + 1, isActive: true });
  } else if (!on && hit) {
    await db.delete(t.featuredProperties).where(eq(t.featuredProperties.id, hit.id));
  }
}
