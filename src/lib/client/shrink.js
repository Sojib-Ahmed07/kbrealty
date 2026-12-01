// src/lib/client/shrink.js
// In the browser, before an admin upload: a photo bigger than ~3.5 MB is resized (longest side 2560 px) and re-saved,
// so it fits Vercel's 4.5 MB request limit. The website shows photos at most ~1920 px wide, so nothing visible is lost.
const LIMIT = 3.5 * 1024 * 1024;
const MAX_SIDE = 2560;

export async function shrinkImage(file) {
  if (!file || !file.size || file.size <= LIMIT || !/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
  try {
    const bmp = await createImageBitmap(file);
    const base = file.name.replace(/\.\w+$/, "");
    // PNG first (keeps transparency), then JPEG at falling quality, then smaller sizes — until it fits
    const tries = [];
    for (const side of [MAX_SIDE, 1920, 1600, 1280]) {
      if (file.type === "image/png") tries.push([side, "image/png", 1]);
      for (const q of [0.88, 0.8, 0.7]) tries.push([side, "image/jpeg", q]);
    }
    for (const [side, type, q] of tries) {
      const scale = Math.min(1, side / Math.max(bmp.width, bmp.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(bmp.width * scale);
      canvas.height = Math.round(bmp.height * scale);
      const ctx = canvas.getContext("2d");
      if (type === "image/jpeg") {
        ctx.fillStyle = "#fff"; // JPEG has no transparency
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise((r) => canvas.toBlob(r, type, q));
      if (blob && blob.size <= LIMIT) return new File([blob], `${base}.${type === "image/png" ? "png" : "jpg"}`, { type });
    }
  } catch {}
  return file;
}

/** FormData copy with every big photo shrunk */
export async function shrinkFormData(fd) {
  const out = new FormData();
  for (const [k, v] of fd.entries()) out.append(k, typeof v === "string" ? v : await shrinkImage(v));
  return out;
}
