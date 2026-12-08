// src/lib/actions/admin/property.js
"use server";
// The tabs of the property page (old PropertyController: storeEmployees, storeAmenities, storeImages, storeVideo,
// deleteImage, deleteVideo, destroy). Deleting a property also removes its 3D model files (Supabase). The Details tab saves through the shared saveResource action.
import { and, eq, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import * as t from "@/db/schema";
import { authorize } from "@/lib/auth/session";
import { deleteModel } from "@/lib/model-storage";
import { checkImage, checkVideo, deleteUpload, deleteVideo, directUpload, hasFile, newVideoName, presignVideo, saveUpload, saveVideo } from "@/lib/storage";

const back = (id, ok, extra = "") => redirect(`/admin/property/${id}?ok=${ok}${extra}`);
async function guard(id) {
  const { error } = await authorize("admin");
  if (error) return { error };
  const [p] = await db.select({ id: t.properties.id }).from(t.properties).where(eq(t.properties.id, Number(id))).limit(1);
  return p ? { id: p.id } : { error: "Property not found." };
}
const done = () => revalidatePath("/", "layout");

/** checkbox lists: employees[] / amenities[] */
async function syncLinks(table, col, propertyId, ids) {
  await db.delete(table).where(eq(table.propertyId, propertyId));
  if (ids.length) await db.insert(table).values(ids.map((x) => ({ propertyId, [col]: x })));
}

export async function saveEmployees(id, _prev, formData) {
  const g = await guard(id);
  if (g.error) return { ok: false, message: g.error };
  const ids = formData.getAll("employees[]").map(Number).filter(Number.isInteger);
  await syncLinks(t.employeeProperty, "employeeId", g.id, ids);
  done();
  back(g.id, "employees");
}

export async function saveAmenities(id, _prev, formData) {
  const g = await guard(id);
  if (g.error) return { ok: false, message: g.error };
  const ids = formData.getAll("amenities[]").map(Number).filter(Number.isInteger);
  await syncLinks(t.amenityProperty, "amenityId", g.id, ids);
  done();
  back(g.id, "amenities");
}

const GROUPS = [
  ["banner_images[]", "banner_slider", "banner_images"],
  ["mini_images[]", "mini_slider", "mini_images"],
  ["360_image", "360_view", "360_image"],
  ["floor_plan_images[]", "floor_plan", "floor_plan_images"],
];

export async function saveImages(id, _prev, formData) {
  const g = await guard(id);
  if (g.error) return { ok: false, message: g.error };
  const errors = {};
  const files = {};
  for (const [field, , label] of GROUPS) {
    const list = formData.getAll(field).filter(hasFile);
    for (const f of list) {
      const bad = await checkImage(f);
      if (bad) errors[label] = bad === "The file is not an image." ? `The ${label.replace(/_/g, " ")} must be an image.` : bad;
    }
    files[field] = list;
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  for (const [field, type] of GROUPS) {
    const list = files[field];
    if (!list.length) continue;
    if (type === "360_view") {
      const old = await db.select().from(t.propertyImages).where(and(eq(t.propertyImages.propertyId, g.id), eq(t.propertyImages.type, type)));
      for (const o of old) {
        await db.delete(t.propertyImages).where(eq(t.propertyImages.id, o.id));
        await deleteUpload(o.imagePath);
      }
    }
    const [{ n }] = await db
      .select({ n: sql`count(*)`.mapWith(Number) })
      .from(t.propertyImages)
      .where(and(eq(t.propertyImages.propertyId, g.id), eq(t.propertyImages.type, type)));
    let i = 0;
    for (const f of type === "360_view" ? list.slice(0, 1) : list) {
      const up = await saveUpload(f, "property");
      await db.insert(t.propertyImages).values({ propertyId: g.id, imagePath: up.path, imageCdn: up.cdn, type, sortOrder: type === "360_view" ? 1 : n + ++i });
    }
  }
  done();
  // the browser sends photos one at a time (Vercel's 4.5 MB limit); only the last one moves on to the message
  if (formData.get("_more") === "1") return { ok: true };
  back(g.id, "images");
}

export async function deleteImage(propertyId, imageId) {
  const g = await guard(propertyId);
  if (g.error) return { ok: false, message: g.error };
  const [img] = await db
    .select()
    .from(t.propertyImages)
    .where(and(eq(t.propertyImages.id, Number(imageId)), eq(t.propertyImages.propertyId, g.id)))
    .limit(1);
  if (!img) back(g.id, "image-missing");
  await db.delete(t.propertyImages).where(eq(t.propertyImages.id, img.id));
  await deleteUpload(img.imagePath);
  done();
  back(g.id, "image-deleted");
}

export async function saveVideoAction(id, _prev, formData) {
  const g = await guard(id);
  if (g.error) return { ok: false, message: g.error };
  const file = formData.get("video");
  if (!hasFile(file)) back(g.id, "no-video");
  const bad = checkVideo(file);
  if (bad) return { ok: false, errors: { video: bad } };
  const old = await db.select().from(t.propertyImages).where(and(eq(t.propertyImages.propertyId, g.id), eq(t.propertyImages.type, "video")));
  const up = await saveVideo(file);
  for (const o of old) {
    await db.delete(t.propertyImages).where(eq(t.propertyImages.id, o.id));
    await deleteVideo(o.videoPath);
  }
  await db.insert(t.propertyImages).values({ propertyId: g.id, videoPath: up.path, videoCdn: up.cdn, type: "video", sortOrder: 1 });
  done();
  back(g.id, "video");
}

export async function deleteVideoAction(propertyId, videoId) {
  const g = await guard(propertyId);
  if (g.error) return { ok: false, message: g.error };
  const [v] = await db
    .select()
    .from(t.propertyImages)
    .where(and(eq(t.propertyImages.id, Number(videoId)), eq(t.propertyImages.propertyId, g.id)))
    .limit(1);
  if (v) {
    await db.delete(t.propertyImages).where(eq(t.propertyImages.id, v.id));
    await deleteVideo(v.videoPath);
  }
  done();
  back(g.id, "video-deleted");
}

export async function deleteProperty(propertyId) {
  const g = await guard(propertyId);
  if (g.error) return { ok: false, message: g.error };
  const imgs = await db.select().from(t.propertyImages).where(eq(t.propertyImages.propertyId, g.id));
  const [p] = await db.select({ f: t.properties.featuredImagePath }).from(t.properties).where(eq(t.properties.id, g.id));
  const models = await db.select({ key: t.propertyModels.modelPath }).from(t.propertyModels).where(eq(t.propertyModels.propertyId, g.id));
  await db.delete(t.properties).where(eq(t.properties.id, g.id)); // images, 3D tabs, links, times, featured rows: foreign keys cascade
  for (const i of imgs) {
    await deleteUpload(i.imagePath);
    await deleteVideo(i.videoPath);
  }
  await deleteUpload(p?.f);
  for (const m of models) await deleteModel(m.key); // 3D files in Supabase Storage
  done();
  redirect("/admin/property?ok=deleted&r=property");
}

/** Video, step 1 (bucket storage only): where the browser should PUT the file. Null = upload through the form instead. */
export async function videoUploadTarget(id, fileName, contentType, size) {
  const g = await guard(id);
  if (g.error) return { error: g.error };
  const mode = directUpload();
  if (!mode) return { direct: false };
  if (!/^video\//.test(contentType)) return { error: "The video field must be a file of type: video/mp4, video/x-msvideo, video/mpeg, video/quicktime, video/webm, video/x-matroska." };
  if (size > 2 * 1024 * 1024 * 1024) return { error: "The video may not be bigger than 2 GB." };
  if (mode === "blob") {
    const name = newVideoName(fileName);
    if (!name) return { error: "The video field must be a file of type: video/mp4, video/x-msvideo, video/mpeg, video/quicktime, video/webm, video/x-matroska." };
    return { direct: "blob", pathname: `property/videos/${name}`, path: `uploads/property/videos/${name}` };
  }
  const target = await presignVideo(fileName, contentType);
  if (!target) return { error: "The video field must be a file of type: video/mp4, video/x-msvideo, video/mpeg, video/quicktime, video/webm, video/x-matroska." };
  return { direct: "s3", ...target };
}

/** Video, step 2: the file is in the bucket — replace the property's video with it. */
export async function attachVideo(id, path, url) {
  const g = await guard(id);
  if (g.error) return { ok: false, message: g.error };
  if (!/^uploads\/property\/videos\/[0-9a-f-]{36}\.(mp4|webm|mov|avi|mpeg|mkv)$/i.test(path)) return { ok: false, message: "Upload failed." };
  const base = (process.env.S3_PUBLIC_URL || "").replace(/\/+$/, "");
  const key = path.replace(/^uploads\//, "");
  // Vercel Blob gives the file's address after the upload; it must be that same file in this store
  const cdn = directUpload() === "blob" ? (typeof url === "string" && (process.env.VERCEL_BLOB_API_URL ? /^https?:\/\// : /^https:\/\//).test(url) && /^[^?#]+$/.test(url) && url.endsWith("/" + key) ? url : null) : `${base}/${key}`;
  if (!cdn) return { ok: false, message: "Upload failed." };
  const old = await db.select().from(t.propertyImages).where(and(eq(t.propertyImages.propertyId, g.id), eq(t.propertyImages.type, "video")));
  for (const o of old) {
    await db.delete(t.propertyImages).where(eq(t.propertyImages.id, o.id));
    await deleteVideo(o.videoPath);
  }
  await db.insert(t.propertyImages).values({ propertyId: g.id, videoPath: path, videoCdn: cdn, type: "video", sortOrder: 1 });
  done();
  back(g.id, "video");
}