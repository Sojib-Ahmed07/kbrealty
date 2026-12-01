// src/components/ui/page-banner.jsx
// Inner-page banner used by About, Contact, Appraisal, Maintenance, Selling / Leasing with KB
// (old .hero-inner-section-area-sidebar). Image from the settings table (<key>_banner_path / _cdn), title as given.
import Image from "next/image";
import { getSettings } from "@/lib/queries/site";
import { media } from "@/lib/media";

/** @param {{ settingKey?: string, fallbackKey?: string, title?: string, titleFromSetting?: boolean }} props */
export default async function PageBanner({ settingKey, fallbackKey, title, titleFromSetting = false }) {
  const s = settingKey ? await getSettings() : {};
  const img =
    (settingKey && media(s[`${settingKey}_banner_path`], s[`${settingKey}_banner_cdn`])) ||
    (fallbackKey && media(s[`${fallbackKey}_banner_path`], s[`${fallbackKey}_banner_cdn`])) ||
    null;
  const heading = titleFromSetting ? s[`${settingKey}_banner_title`] || (fallbackKey && s[`${fallbackKey}_banner_title`]) || title : title;
  return (
    <div className="hero-inner-section-area-sidebar">
      {img ? <Image src={img.src} alt="" fill preload loading="eager" fetchPriority="high" sizes="100vw" className="hero-img1" /> : null}
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="hero-header-area text-center">{heading ? <h1>{heading}</h1> : null}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
