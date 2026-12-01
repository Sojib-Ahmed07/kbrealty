// src/lib/fa-lookup.js
// Server only: turns a Font Awesome class stored in the database ("fas fa-car", "fa-solid fa-wifi",
// "fa-brands fa-youtube") into icon data for <Icon>. Unknown names → null (the old site showed nothing either).
// The full icon sets stay on the server; only the SVG of icons actually used reaches the browser.
import "server-only";
import { fas } from "@fortawesome/free-solid-svg-icons";
import { fab } from "@fortawesome/free-brands-svg-icons";

const solid = new Map();
const brands = new Map();
for (const def of Object.values(fas)) {
  solid.set(def.iconName, def);
  for (const alias of def.icon[2] || []) if (typeof alias === "string") solid.set(alias, def);
}
for (const def of Object.values(fab)) brands.set(def.iconName, def);

export function faFromClass(cls) {
  const parts = String(cls ?? "").toLowerCase().split(/\s+/);
  const isBrand = parts.some((p) => p === "fab" || p === "fa-brands");
  const name = parts
    .filter((p) => p.startsWith("fa-") && !["fa-solid", "fa-regular", "fa-brands", "fa-light"].includes(p))
    .map((p) => p.slice(3))[0];
  if (!name) return null;
  return (isBrand ? brands.get(name) : solid.get(name) || brands.get(name)) ?? null;
}
