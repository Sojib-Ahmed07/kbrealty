// src/components/listing/listing-banner.jsx
// Grey / image banner at the top of the listing pages (and the 404 page). Its own file so pages that only need the
// banner don't load the listing map (Leaflet) and its CSS.
import Image from "next/image";
import { getSettings } from "@/lib/queries/site";
import { media } from "@/lib/media";

export async function ListingBanner({ title, children }) {
  const settings = await getSettings();
  const banner = media(settings.property_listing_banner_path, settings.property_listing_banner_cdn);
  return (
    <div className="hero-inner-section-area grid-area">
      {banner ? <Image src={banner.src} alt="" fill preload loading="eager" sizes="100vw" className="hero-img1" /> : null}
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="hero-header-area text-center">
              <div className="space24" />
              <h1>{title}</h1>
            </div>
            <div className="space80" />
          </div>
        </div>
      </div>
      {children}
    </div>
  );
}
