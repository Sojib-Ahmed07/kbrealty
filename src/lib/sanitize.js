// src/lib/sanitize.js
// Property descriptions come from VaultRE / the admin as HTML. Only simple formatting tags are kept; scripts,
// styles, frames, event handlers and javascript: links are removed. Plain text gets <p> / <br> like the old page.

const KEEP = new Set(["p", "br", "strong", "b", "em", "i", "u", "ul", "ol", "li", "a", "span", "div", "blockquote", "h2", "h3", "h4", "h5", "h6", "hr", "sup", "sub"]);
const DROP_WITH_CONTENT = /<(script|style|iframe|object|embed|noscript|template|svg|math|form|textarea|select)\b[\s\S]*?<\/\1\s*>/gi;

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function safeHref(attrs) {
  const m = attrs.match(/\bhref\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/i);
  const href = (m?.[2] ?? m?.[3] ?? m?.[4] ?? "").trim();
  return /^(https?:|mailto:|tel:|\/(?!\/)|#)/i.test(href) ? href : null;
}

/** @param {string|null} input */
export function descriptionHtml(input) {
  let s = String(input ?? "");
  if (!/<[^>]+>/.test(s)) {
    // old page: split on blank lines → <p>, single newlines → <br>
    return s
      .split(/\r\n\r\n|\n\n|\r\r/)
      .map((p) => p.trim())
      .filter(Boolean)
      .map((p) => `<p>${esc(p).replace(/\r?\n/g, "<br>")}</p>`)
      .join("");
  }
  s = s.replace(/<!--[\s\S]*?-->/g, "").replace(DROP_WITH_CONTENT, "");
  // h1 inside a description would compete with the page heading → h2
  s = s.replace(/<(\/?)h1\b/gi, "<$1h2");
  // allowed tags are rebuilt without attributes; every other "<" or ">" becomes text
  return s.replace(/<(\/?)([a-z][a-z0-9]*)\b([^<>]*)>|[<>]/gi, (m, close, tag, attrs) => {
    if (!tag) return m === "<" ? "&lt;" : "&gt;";
    tag = tag.toLowerCase();
    if (!KEEP.has(tag)) return "";
    if (close) return `</${tag}>`;
    if (tag === "a") {
      const href = safeHref(attrs);
      return href ? `<a href="${esc(href)}" rel="nofollow noopener noreferrer" target="_blank">` : "<a>";
    }
    return `<${tag}>`;
  });
}
