// src/app/not-found.jsx
// 404 for addresses that match no page at all. Draws the website header/footer itself, because the root
// layout has none (they live in the (site) group).
import { SiteChrome } from "@/components/layout/site-chrome";
import NotFoundContent from "@/components/pages/not-found-content";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return (
    <SiteChrome>
      <NotFoundContent />
    </SiteChrome>
  );
}
