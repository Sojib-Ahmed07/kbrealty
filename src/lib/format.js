// src/lib/format.js
// Small text helpers shared by pages (server and client safe).

/** "$650,000" / the agent's price label / "Contact Agent". Same rule as the old property card,
 *  except a price of 0 shows "Contact Agent" instead of "$0". */
export function priceText(p) {
  if (p?.priceLabel) return p.priceLabel;
  const n = Math.trunc(Number(p?.price) || 0);
  return n > 0 ? "$" + n.toLocaleString("en-AU") : "Contact Agent";
}

/** Laravel's Str::limit: cut to `max` characters and add "...". */
export function limit(text, max = 100) {
  const s = String(text ?? "");
  return s.length <= max ? s : s.slice(0, max).trimEnd() + "...";
}

export const ucFirst = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

/** Links stored in the database point at the old domains; make them relative so they stay on this site. */
export function siteLink(href) {
  if (!href) return "#";
  try {
    const u = new URL(href);
    if (/^(www\.)?(kbrealty\.com\.au)$/i.test(u.hostname)) return u.pathname + u.search + u.hash || "/";
  } catch {
    /* relative already */
  }
  return href;
}
