// src/app/(site)/not-found.jsx
// 404 inside the website (e.g. a property that no longer exists) — the (site) layout already draws header/footer.
import NotFoundContent from "@/components/pages/not-found-content";

export const metadata = { title: "Page not found", robots: { index: false } };

export default function NotFound() {
  return <NotFoundContent />;
}
