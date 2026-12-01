// src/components/pages/not-found-content.jsx
// The "Page not found" content (banner + message + links), shared by both 404 files.
import Link from "next/link";
import { ListingBanner } from "@/components/listing/listing-banner";
import { ThemeBtn } from "@/components/ui/svg";

export default function NotFoundContent() {
  return (
    <>
      <ListingBanner title="Page not found" />
      <div className="property-inner-section sp2">
        <div className="container text-center">
          <p>Sorry, we couldn&apos;t find that page. It may have moved, or the property may no longer be listed.</p>
          <div className="space32" />
          <div className="btn-area1">
            <ThemeBtn href="/property-list?type=">View Listing</ThemeBtn>{" "}
            <Link href="/" className="theme-btn1">
              Home
            </Link>
          </div>
        </div>
      </div>
    </>
  );
}
