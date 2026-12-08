// src/lib/actions/admin/models.js
"use server";
// 3D Tour tab of the admin property page (new feature). The .glb goes straight from the browser to Supabase Storage:
//   1. modelUploadTarget  → checks rights + size, returns a one-time upload address
//   2. the browser PUTs the file there (with a progress bar)
//   3. attachModel        → checks the file in the bucket is a real .glb, saves the tab
// Then: saveModel (title, credit, start view, show / hide), moveModel (order), deleteModelAction.
import { and, asc, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/db";
import * as t from "@/db/schema";
import { authorize } from "@/lib/auth/session";
import { MAX_MODEL_MB, checkUploadedModel, createModelUpload, deleteModel, isModelKey, modelPublicUrl, modelsConfigured, newModelKey } from "@/lib/model-storage";

const back = (id, ok) => redirect(`/admin/property/${id}?ok=${ok}`);
const done = () => revalidatePath("/", "layout");

async function guard(id) {
    const { error } = await authorize("admin");
    if (error) return { error };
    const [p] = await db.select({ id: t.properties.id }).from(t.properties).where(eq(t.properties.id, Number(id))).limit(1);
    return p ? { id: p.id } : { error: "Property not found." };
}

// model-viewer camera syntax: orbit = "<angle> <angle> <distance>", target = "<x> <y> <z>"; "auto" allowed anywhere
const num = String.raw`-?\d+(\.\d+)?`;
const ORBIT = new RegExp(String.raw`^(auto|${num}(deg|rad))\s+(auto|${num}(deg|rad))\s+(auto|${num}(m|cm|mm|%))$`, "i");
const TARGET = new RegExp(String.raw`^(auto|${num}(m|cm|mm))\s+(auto|${num}(m|cm|mm))\s+(auto|${num}(m|cm|mm))$`, "i");
const blank = (v) => (typeof v === "string" && v.trim() ? v.trim().replace(/\s+/g, " ") : null);

const fields = z.object({
    title: z
        .string({ error: "The title field is required." })
        .trim()
        .min(1, "The title field is required.")
        .max(60, "The title may not be greater than 60 characters."),
    credit: z.string().max(500, "The credit may not be greater than 500 characters.").nullable(),
    cameraOrbit: z
        .string()
        .nullable()
        .refine((v) => v === null || ORBIT.test(v), 'Start angle must look like "-20deg 75deg 34m" (or leave it empty).'),
    cameraTarget: z
        .string()
        .nullable()
        .refine((v) => v === null || TARGET.test(v), 'Look-at point must look like "5m 3m -6m" (or leave it empty).'),
});

const read = (src) =>
    fields.safeParse({
        title: typeof src.title === "string" ? src.title : "",
        credit: blank(src.credit),
        cameraOrbit: blank(src.cameraOrbit),
        cameraTarget: blank(src.cameraTarget),
    });
const errorsOf = (r) => Object.fromEntries(r.error.issues.map((i) => [i.path[0], i.message]));

/** Step 1: where the browser should PUT the file. */
export async function modelUploadTarget(propertyId, { title, credit, cameraOrbit, cameraTarget, size } = {}) {
    const g = await guard(propertyId);
    if (g.error) return { ok: false, message: g.error };
    if (!modelsConfigured()) return { ok: false, message: "3D storage is not set up: add SUPABASE_URL and SUPABASE_SECRET_KEY (see START-HERE.md)." };
    const r = read({ title, credit, cameraOrbit, cameraTarget });
    const errors = r.success ? {} : errorsOf(r);
    if (!Number.isFinite(size) || size <= 0) errors.model = "Please choose a .glb file.";
    else if (size > MAX_MODEL_MB * 1024 * 1024) errors.model = `The model may not be bigger than ${MAX_MODEL_MB} MB. Run npm run model:optimize on it first.`;
    if (Object.keys(errors).length) return { ok: false, errors };
    try {
        const up = await createModelUpload(newModelKey(g.id));
        return { ok: true, uploadUrl: up.uploadUrl, key: up.key };
    } catch {
        return { ok: false, message: "Could not reach Supabase Storage. Please try again." };
    }
}

/** Step 3: the file is in the bucket — check it and add the tab at the end. */
export async function attachModel(propertyId, { key, title, credit, cameraOrbit, cameraTarget } = {}) {
    const g = await guard(propertyId);
    if (g.error) return { ok: false, message: g.error };
    if (!isModelKey(key, g.id)) return { ok: false, message: "Upload failed." };
    const r = read({ title, credit, cameraOrbit, cameraTarget });
    if (!r.success) {
        await deleteModel(key);
        return { ok: false, errors: errorsOf(r) };
    }
    const check = await checkUploadedModel(key);
    if (!check.ok) return { ok: false, errors: { model: check.message } };
    const [{ n }] = await db
        .select({ n: sql`coalesce(max(${t.propertyModels.sortOrder}), 0)`.mapWith(Number) })
        .from(t.propertyModels)
        .where(eq(t.propertyModels.propertyId, g.id));
    await db.insert(t.propertyModels).values({
        propertyId: g.id,
        ...r.data,
        modelPath: key,
        modelCdn: modelPublicUrl(key),
        fileSize: check.size,
        sortOrder: n + 1,
    });
    done();
    back(g.id, "model-added");
}

/** Edit a tab (title, credit, start view, shown on the website or not). */
export async function saveModel(propertyId, modelId, _prev, formData) {
    const g = await guard(propertyId);
    if (g.error) return { ok: false, message: g.error };
    const values = {
        title: formData.get("title"),
        credit: formData.get("credit"),
        cameraOrbit: formData.get("cameraOrbit"),
        cameraTarget: formData.get("cameraTarget"),
    };
    const r = read(values);
    // typed values go back to the form so nothing is lost after an error
    if (!r.success) return { ok: false, errors: errorsOf(r), values: { ...values, isActive: formData.get("isActive") === "1" } };
    await db
        .update(t.propertyModels)
        .set({ ...r.data, isActive: formData.get("isActive") === "1", updatedAt: sql`now()` })
        .where(and(eq(t.propertyModels.id, Number(modelId)), eq(t.propertyModels.propertyId, g.id)));
    done();
    back(g.id, "model-saved");
}

/** Move a tab one place up (-1) or down (+1). */
export async function moveModel(propertyId, modelId, dir) {
    const g = await guard(propertyId);
    if (g.error) return { ok: false, message: g.error };
    const list = await db
        .select({ id: t.propertyModels.id })
        .from(t.propertyModels)
        .where(eq(t.propertyModels.propertyId, g.id))
        .orderBy(asc(t.propertyModels.sortOrder), asc(t.propertyModels.id));
    const i = list.findIndex((m) => m.id === Number(modelId));
    const j = i + (dir < 0 ? -1 : 1);
    if (i < 0 || j < 0 || j >= list.length) return { ok: true };
    [list[i], list[j]] = [list[j], list[i]];
    for (const [k, m] of list.entries()) await db.update(t.propertyModels).set({ sortOrder: k + 1 }).where(eq(t.propertyModels.id, m.id));
    done();
    back(g.id, "model-saved");
}

export async function deleteModelAction(propertyId, modelId) {
    const g = await guard(propertyId);
    if (g.error) return { ok: false, message: g.error };
    const [m] = await db
        .select()
        .from(t.propertyModels)
        .where(and(eq(t.propertyModels.id, Number(modelId)), eq(t.propertyModels.propertyId, g.id)))
        .limit(1);
    if (m) {
        await db.delete(t.propertyModels).where(eq(t.propertyModels.id, m.id));
        await deleteModel(m.modelPath);
    }
    done();
    back(g.id, "model-deleted");
}