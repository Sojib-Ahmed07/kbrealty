// src/components/ui/property-card.jsx
// Property card used on the home page and listing pages (old property-card.blade.php).
import Image from "next/image";
import Link from "next/link";
import { faCar, faLocationDot } from "@fortawesome/free-solid-svg-icons";
import Icon from "@/components/ui/icon";
import { asset, media } from "@/lib/media";
import { priceText, ucFirst } from "@/lib/format";

const bed = asset("icons/bed1.svg");
const bath = asset("icons/bath1.svg");

/**
 * @param {{ property: object, className?: string, priority?: boolean, variant?: "default" | "sold" }} props
 * variant "sold" = the old sold-property-card.blade.php (always a SOLD badge, no sticker row).
 */
export default function PropertyCard({ property: p, className = "", priority = false, variant = "default" }) {
  const sold = variant === "sold";
  const img = media(p.featuredImagePath, p.featuredImageCdn);
  const href = `/property/${p.slug}`;
  const sticker = p.status === "sold" ? "Sold" : p.status === "rented" ? "Leased" : `For ${ucFirst(p.listingType)}`;
  return (
    <div className={className}>
      <div
        className="property-boxarea property-card-wrapper"
        data-property-id={p.id}
        data-lat={p.latitude ?? undefined}
        data-lng={p.longitude ?? undefined}
        data-title={p.title}
      >
        <div className="img1">
          {img ? (
            <Link href={href} tabIndex={-1} aria-hidden="true">
              <Image
                src={img.src}
                alt=""
                fill
                sizes="(max-width: 767px) 100vw, (max-width: 1199px) 50vw, 25vw"
                loading={priority ? "eager" : "lazy"}
              />
            </Link>
          ) : null}
          {sold || p.status === "sold" ? <span className="sold-badge">SOLD</span> : null}
          {!sold && p.status === "rented" ? <span className="sold-badge">LEASED</span> : null}
        </div>
        <div className="content-area">
          <Link className="truncate-1" href={href} title={p.title}>
            {p.title}
          </Link>
          <p className="truncate-1" title={p.address}>
            <Icon icon={faLocationDot} /> {p.address}
          </p>
          <div className="space20" />
          <p className="truncate-1" style={{ fontSize: 15, fontWeight: 550 }}>
            {priceText(p)}
          </p>
          <div className="space10" />
          {p.bedrooms || p.bathrooms || p.garages ? (
            <ul style={sold ? { paddingBottom: 0, borderBottom: "none" } : undefined}>
              {p.bedrooms ? (
                <li>
                  <span>
                    <Image src={bed.src} width={bed.width} height={bed.height} alt="Bedrooms" unoptimized />x{p.bedrooms}
                  </span>
                </li>
              ) : null}
              {p.bathrooms ? (
                <li>
                  <span>
                    <Image src={bath.src} width={bath.width} height={bath.height} alt="Bathrooms" unoptimized />x{p.bathrooms}
                  </span>
                </li>
              ) : null}
              {p.garages ? (
                <li>
                  <span>
                    <Icon icon={faCar} title="Car spaces" /> x{p.garages}
                  </span>
                </li>
              ) : null}
            </ul>
          ) : (
            <ul style={sold ? { paddingBottom: 0, borderBottom: "none" } : undefined}>
              <li aria-hidden="true">
                <div className="space32" />
              </li>
            </ul>
          )}
          {sold ? null : (
            <div className="btn-area">
              <span />
              <span className="listing-sticker">{sticker}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
