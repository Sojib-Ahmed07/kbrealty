// src/app/(site)/layout.jsx
// Website layout: header, mobile menu, search pop-up, page, CTA band, footer — like the old website/app.blade.php.
// (site) is a route group: it does not change any URL.
import { SiteChrome } from "@/components/layout/site-chrome";

export default function SiteLayout({ children }) {
  return <SiteChrome>{children}</SiteChrome>;
}
