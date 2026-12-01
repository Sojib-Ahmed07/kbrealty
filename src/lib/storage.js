// src/lib/storage.js
// Where uploaded pictures go (admin forms in Batches 7–8 use this).
//
//   STORAGE_DRIVER=local (default)  → public/uploads/<folder>/<file>. Good for `npm run dev` on your PC.
//                                     Vercel / Cloudflare can't save files, so don't use it there.
//   STORAGE_DRIVER=blob             → Vercel Blob (free on Vercel Hobby, no card: 1 GB storage, 10 GB transfer a month).
//                                     Needs BLOB_READ_WRITE_TOKEN — Vercel adds it when you create a Blob store.
//                                     The recommended choice for this site.
//   STORAGE_DRIVER=s3               → any S3-compatible bucket: Cloudflare R2 (10 GB free), Backblaze B2, AWS S3…
//                                     Needs S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY,
//                                     S3_PUBLIC_URL (the bucket's public address, e.g. https://img.kielerbrown.com.au).
//
// The database keeps both columns like the old site: *_path = "uploads/<folder>/<file>", *_cdn = full public URL.
// File names are "<random id>_<width>x<height>.<ext>", so pages know the size without opening the file.
import "server-only";
import { imageSize } from "image-size";

export const MAX_UPLOAD_MB = 5;
const TYPES = { jpg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif" };

const driver = () => (process.env.STORAGE_DRIVER || "local").toLowerCase();

/** true for a real file in a FormData field (an empty file input sends a 0-byte File) */
export const hasFile = (v) => v && typeof v === "object" && typeof v.arrayBuffer === "function" && v.size > 0;

/**
 * Checks a picture before saving. Returns an error message or null.
 * Looks at the file's bytes, not its name, so a renamed file can't pass as an image. SVG is not allowed (it can
 * carry scripts).
 */
export async function checkImage(file, { maxMb = MAX_UPLOAD_MB } = {}) {
  if (!hasFile(file)) return "Please choose an image.";
  if (file.size > maxMb * 1024 * 1024) return `The image may not be bigger than ${maxMb} MB.`;
  try {
    const info = imageSize(new Uint8Array(await file.arrayBuffer()));
    const ext = info.type === "jpeg" ? "jpg" : info.type;
    if (!TYPES[ext]) return "The image must be a JPG, PNG, WebP, GIF or AVIF file.";
    return null;
  } catch {
    return "The file is not an image.";
  }
}

/**
 * Saves a picture and returns { path, cdn, width, height } for the database.
 * @param {File} file   from formData.get("image") — check it with checkImage() first
 * @param {string} folder e.g. "home", "employee", "property"
 */
export async function saveUpload(file, folder) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const info = imageSize(bytes);
  const ext = info.type === "jpeg" ? "jpg" : info.type;
  if (!TYPES[ext]) throw new Error("Unsupported image type");
  const safeFolder = String(folder).replace(/[^a-z0-9_-]/gi, "") || "default";
  const name = `${crypto.randomUUID()}_${info.width}x${info.height}.${ext}`;
  const path = `uploads/${safeFolder}/${name}`;

  if (driver() === "blob") {
    const { put } = await import("@vercel/blob");
    const r = await put(`${safeFolder}/${name}`, Buffer.from(bytes), { access: "public", contentType: TYPES[ext], addRandomSuffix: false, cacheControlMaxAge: 31536000 });
    return { path, cdn: r.url, width: info.width, height: info.height };
  }
  if (driver() === "s3") {
    const key = `${safeFolder}/${name}`;
    const res = await s3("PUT", key, bytes, TYPES[ext]);
    if (!res.ok) throw new Error(`Upload failed (${res.status})`);
    return { path, cdn: `${publicBase()}/${key}`, width: info.width, height: info.height };
  }

  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const dir = join(process.cwd(), "public", "uploads", safeFolder);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), bytes);
  return { path, cdn: `/${path}`, width: info.width, height: info.height };
}

/**
 * Removes a picture that was replaced or deleted. Only touches files this system uploaded (name with _WxH),
 * never the old site's pictures that ship with the project.
 */
export async function deleteUpload(path) {
  if (!path || !/^uploads\/[\w-]+\/[0-9a-f-]{36}_\d+x\d+\.\w+$/i.test(path)) return;
  try {
    if (driver() === "blob") await (await import("@vercel/blob")).del(path.replace(/^uploads\//, ""));
    else if (driver() === "s3") await s3("DELETE", path.replace(/^uploads\//, ""));
    else {
      const { unlink } = await import("node:fs/promises");
      const { join } = await import("node:path");
      await unlink(join(process.cwd(), "public", path));
    }
  } catch {
    // already gone — fine
  }
}

const publicBase = () => (process.env.S3_PUBLIC_URL || "").replace(/\/+$/, "");

async function s3(method, key, body, contentType) {
  const { AwsClient } = await import("aws4fetch");
  const client = new AwsClient({
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    region: process.env.S3_REGION || "auto",
    service: "s3",
  });
  const url = `${process.env.S3_ENDPOINT.replace(/\/+$/, "")}/${process.env.S3_BUCKET}/${key}`;
  const headers = contentType ? { "content-type": contentType, "cache-control": "public, max-age=31536000, immutable" } : {};
  return client.fetch(url, { method, body, headers });
}

const VIDEO_TYPES = { mp4: "video/mp4", webm: "video/webm", mov: "video/quicktime", avi: "video/x-msvideo", mpeg: "video/mpeg", mkv: "video/x-matroska" };
export const MAX_VIDEO_MB = 50;

/** Checks a property video (old rule: mp4, avi, mpeg, mov, webm, mkv). Returns an error message or null. */
export function checkVideo(file) {
  if (!hasFile(file)) return "Please choose a video.";
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!VIDEO_TYPES[ext] || !String(file.type).startsWith("video/")) return "The video field must be a file of type: video/mp4, video/x-msvideo, video/mpeg, video/quicktime, video/webm, video/x-matroska.";
  if (file.size > MAX_VIDEO_MB * 1024 * 1024) return `The video may not be bigger than ${MAX_VIDEO_MB} MB.`;
  return null;
}

/** Saves a video → { path, cdn } ("uploads/property/videos/<id>.<ext>") */
export async function saveVideo(file) {
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = `${crypto.randomUUID()}.${ext}`;
  const path = `uploads/property/videos/${name}`;
  if (driver() === "blob") {
    const { put } = await import("@vercel/blob");
    const r = await put(`property/videos/${name}`, Buffer.from(bytes), { access: "public", contentType: VIDEO_TYPES[ext], addRandomSuffix: false });
    return { path, cdn: r.url };
  }
  if (driver() === "s3") {
    const key = `property/videos/${name}`;
    const res = await s3("PUT", key, bytes, VIDEO_TYPES[ext]);
    if (!res.ok) throw new Error(`Upload failed (${res.status})`);
    return { path, cdn: `${publicBase()}/${key}` };
  }
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { join } = await import("node:path");
  const dir = join(process.cwd(), "public", "uploads", "property", "videos");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, name), bytes);
  return { path, cdn: `/${path}` };
}

/** Removes a video this system uploaded. */
export async function deleteVideo(path) {
  if (!path || !/^uploads\/property\/videos\/[0-9a-f-]{36}\.\w+$/i.test(path)) return;
  try {
    if (driver() === "blob") await (await import("@vercel/blob")).del(path.replace(/^uploads\//, ""));
    else if (driver() === "s3") await s3("DELETE", path.replace(/^uploads\//, ""));
    else {
      const { unlink } = await import("node:fs/promises");
      const { join } = await import("node:path");
      await unlink(join(process.cwd(), "public", path));
    }
  } catch {}
}

/** "blob" | "s3" | null — where big videos go straight from the browser */
export const directUpload = () => (driver() === "blob" ? "blob" : driver() === "s3" ? "s3" : null);
export const usesBucket = () => directUpload() !== null;
/** "<random id>.<ext>" for a new video, or null when the type isn't allowed */
export function newVideoName(fileName) {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  return VIDEO_TYPES[ext] ? `${crypto.randomUUID()}.${ext}` : null;
}

/**
 * A short-lived (10 min) address the browser can PUT a video to, straight into the bucket — so big videos don't pass
 * through Vercel (4.5 MB limit). The bucket needs a CORS rule allowing PUT from the site (see START-HERE.md).
 */
export async function presignVideo(fileName, contentType) {
  const ext = (fileName.split(".").pop() || "").toLowerCase();
  if (!VIDEO_TYPES[ext]) return null;
  const name = `${crypto.randomUUID()}.${ext}`;
  const key = `property/videos/${name}`;
  const { AwsClient } = await import("aws4fetch");
  const client = new AwsClient({
    accessKeyId: process.env.S3_ACCESS_KEY_ID,
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY,
    region: process.env.S3_REGION || "auto",
    service: "s3",
  });
  const url = new URL(`${process.env.S3_ENDPOINT.replace(/\/+$/, "")}/${process.env.S3_BUCKET}/${key}`);
  url.searchParams.set("X-Amz-Expires", "600");
  const signed = await client.sign(new Request(url, { method: "PUT", headers: { "content-type": contentType || VIDEO_TYPES[ext] } }), {
    aws: { signQuery: true },
  });
  return { url: signed.url, path: `uploads/${key}`, cdn: `${publicBase()}/${key}`, contentType: contentType || VIDEO_TYPES[ext] };
}
