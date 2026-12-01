// scripts/build-media.mjs
// Writes src/lib/media-sizes.json: width/height of every image in public/uploads and public/website/assets/img.
// next/image needs the real size of each picture to reserve its space before it loads (no layout jump = better CLS).
// Runs automatically before `npm run dev` and `npm run build`.

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { imageSize } from "image-size";

const ROOTS = ["public/uploads", "public/website/assets/img"];
const out = {};

function walk(dir) {
  let entries = [];
  try {
    entries = readdirSync(dir);
  } catch {
    return;
  }
  for (const name of entries) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full);
    else if (/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(name)) {
      try {
        const { width, height } = imageSize(readFileSync(full));
        if (width && height) out["/" + relative("public", full).split(sep).join("/")] = [width, height];
      } catch {
        /* not an image we can read — next/image falls back to a default size */
      }
    }
  }
}

ROOTS.forEach(walk);
writeFileSync("src/lib/media-sizes.json", JSON.stringify(out));
console.log(`media-sizes.json: ${Object.keys(out).length} images`);
