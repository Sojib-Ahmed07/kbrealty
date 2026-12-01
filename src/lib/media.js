// src/lib/media.js
// Turns the old database's image columns into something next/image can use.
//
// Every image row has a `*_path` (old local file, "uploads/<folder>/<file>") and a `*_cdn` (full URL, or an old
// relative "/folder/file"). Rule:
//   • property photos   → the VaultRE URL in `*_cdn` (the 260 MB of local copies are not shipped with the site)
//   • everything else   → the local copy in /public/uploads (shipped with the site, optimised by next/image)
//   • no local path     → `*_cdn` if it is a full URL (e.g. future uploads to cloud storage)
import sizes from "./media-sizes.json";

const isUrl = (s) => typeof s === "string" && /^https?:\/\//i.test(s);

/**
 * @param {string|null} path  e.g. "uploads/home/abc.png"
 * @param {string|null} [cdn] e.g. "https://propertyphotos.vaultre.com.au/…"
 * @returns {{ src: string, width: number, height: number, known: boolean } | null}
 */
export function media(path, cdn) {
  let src = null;
  const local = path ? "/" + String(path).replace(/^\/+/, "") : null;
  if (local && sizes[local]) src = local;
  else if (isUrl(cdn)) src = cdn;
  else if (local && (!local.startsWith("/uploads/property/") || sizeFromName(local))) src = local; // new uploads are kept
  if (!src) return null;
  // Uploads made by the new admin carry their size in the name: "<id>_<width>x<height>.<ext>" (src/lib/storage.js).
  const size = sizes[src] ?? sizeFromName(src);
  return { src, width: size?.[0] ?? 1200, height: size?.[1] ?? 900, known: Boolean(size) };
}

function sizeFromName(src) {
  const m = /_(\d{1,5})x(\d{1,5})\.\w+$/.exec(src);
  return m ? [Number(m[1]), Number(m[2])] : null;
}

/** Theme asset (public/website/assets/img/…), with its size. */
export function asset(file) {
  const src = "/website/assets/img/" + file.replace(/^\/+/, "");
  const size = sizes[src];
  return { src, width: size?.[0] ?? 24, height: size?.[1] ?? 24 };
}
