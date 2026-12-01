// src/app/robots.js
// /robots.txt — everything public may be crawled except search-result pages, the admin and APIs.
const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/kb-admin", "/api/", "/property-filter-search", "/property-text-search", "/search-locations", "/location-search-by-id"] }],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}
