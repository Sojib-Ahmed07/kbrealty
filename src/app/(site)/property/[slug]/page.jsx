// src/app/property/[slug]/page.jsx
// Property details (old property-details.blade.php): photo carousel, price / features / address, extra photos,
// description, amenities, video, map, 360° view, floor plans, agents + enquiry form, inspection / auction times.
import Image from "next/image";
import { notFound } from "next/navigation";
import { faCar } from "@fortawesome/free-solid-svg-icons";
import Icon from "@/components/ui/icon";
import OwlCarousel from "@/components/ui/owl-carousel";
import { Svg } from "@/components/ui/svg";
import VideoBlock from "@/components/property/video-block";
import Tour3D from "@/components/property/tour-3d";
import InquiryForm from "@/components/property/inquiry-form";
import { AgentSlider, FloorPlans, Rotate360 } from "@/components/property/interactive";
import { getPropertyBySlug } from "@/lib/queries/property";
import { asset, media } from "@/lib/media";
import { priceText } from "@/lib/format";
import { descriptionHtml } from "@/lib/sanitize";
import { faFromClass } from "@/lib/fa-lookup";
import { dayMonth, isoLocal, time12, weekday } from "@/lib/dates";
import { sendInquiry } from "./actions";

export const revalidate = 600;

const SITE = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const plain = (html) =>
  String(html ?? "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const p = await getPropertyBySlug(slug);
  if (!p) return { title: "Property not found", robots: { index: false } };
  const img = p.bannerImages.map((i) => media(i.imagePath, i.imageCdn)).find(Boolean);
  const desc = plain(p.description).slice(0, 155) || `${p.title} — ${p.address}. ${priceText(p)}.`;
  return {
    title: p.title,
    description: desc,
    alternates: { canonical: `/property/${p.slug}` },
    openGraph: { title: p.title, description: desc, url: `/property/${p.slug}`, images: img ? [{ url: img.src }] : undefined },
  };
}

function videoInfo(v) {
  if (!v) return null;
  const local = v.videoPath && !/^https?:/i.test(v.videoPath) ? v.videoPath : null;
  // uploaded file: in the storage bucket (full URL) or, with STORAGE_DRIVER=local, in public/uploads/property/videos
  const stored = /^https?:/i.test(v.videoCdn || "") || /^\/uploads\/property\/videos\//.test(v.videoCdn || "");
  if (local && stored && !/youtu|facebook|fb\.watch/i.test(v.videoCdn)) {
    const ext = v.videoCdn.split("?")[0].split(".").pop().toLowerCase();
    return { kind: "file", src: v.videoCdn, mime: ext === "webm" ? "video/webm" : ext === "ogg" ? "video/ogg" : "video/mp4" };
  }
  const url = v.videoCdn || "";
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/);
  if (yt) return { kind: "youtube", src: url, youtubeId: yt[1] };
  if (/facebook\.com|fb\.watch/i.test(url)) return { kind: "facebook", src: url };
  return null;
}

export default async function PropertyPage({ params }) {
  const { slug } = await params;
  const p = await getPropertyBySlug(slug);
  if (!p) notFound();

  const banners = p.bannerImages.map((i) => media(i.imagePath, i.imageCdn)).filter(Boolean);
  const minis = p.miniImages.map((i) => media(i.imagePath, i.imageCdn)).filter(Boolean);
  const video = videoInfo(p.video);
  const view360 = p.view360 ? media(p.view360.imagePath, p.view360.imageCdn) : null;
  const plans = p.floorPlans.map((i) => media(i.imagePath, i.imageCdn)).filter(Boolean);
  const bed = asset("icons/bed1.svg");
  const bath = asset("icons/bath1.svg");
  const sq = asset("icons/sqare1.svg");
  const rotate = asset("icons/rotate.svg");

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: p.title,
    url: `${SITE}/property/${p.slug}`,
    image: banners.slice(0, 5).map((b) => (b.src.startsWith("http") ? b.src : SITE + b.src)),
    description: plain(p.description).slice(0, 500) || undefined,
    offers: {
      "@type": "Offer",
      businessFunction: p.listingType === "rent" ? "http://purl.org/goodrelations/v1#LeaseOut" : "http://purl.org/goodrelations/v1#Sell",
      priceCurrency: p.currency || "AUD",
      price: Number(p.price) > 0 ? Number(p.price) : undefined,
      availability: p.status === "available" ? "https://schema.org/InStock" : "https://schema.org/SoldOut",
    },
    about: {
      "@type": "SingleFamilyResidence",
      address: {
        "@type": "PostalAddress",
        streetAddress: p.address,
        addressLocality: p.suburb?.name,
        postalCode: p.suburb?.postcode,
        addressRegion: p.suburb?.stateCode || "VIC",
        addressCountry: "AU",
      },
      numberOfRooms: p.bedrooms || undefined,
      numberOfBathroomsTotal: p.bathrooms || undefined,
      geo: p.latitude ? { "@type": "GeoCoordinates", latitude: Number(p.latitude), longitude: Number(p.longitude) } : undefined,
    },
  };

  return (
    <div className="properties-details2-area sp1">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <h1 className="visually-hidden">{p.title}</h1>
            <div className="images-area-details">
              {banners.length ? (
                <OwlCarousel className="img2-carousel" label="Property photos" nav dots timeout={5000} speed={1500}>
                  {banners.map((b, k) => (
                    <div className="banner-slide" key={k}>
                      <Image
                        src={b.src}
                        alt={`${p.title} — photo ${k + 1}`}
                        fill
                        sizes="(max-width: 1400px) 100vw, 1320px"
                        preload={k === 0}
                        loading={k === 0 ? "eager" : "lazy"}
                        fetchPriority={k === 0 ? "high" : "auto"}
                      />
                    </div>
                  ))}
                </OwlCarousel>
              ) : null}
            </div>

            <div className="space80" />
            <div className="row">
              <div className="col-lg-8">
                <div className="details-siderbar">
                  <div className="content-area">
                    <span className="property-ribbon">{String(p.listingType).toUpperCase()}</span>
                    <div className="content heading2">
                      <p className="truncate-1" style={{ fontWeight: 550 }}>
                        {priceText(p)}
                      </p>
                    </div>
                    <div className="list-area">
                      <div className="list">
                        <ul>
                          <li>Features:</li>
                          {p.bedrooms ? (
                            <li>
                              <a>
                                <Image src={bed.src} width={bed.width} height={bed.height} alt="Bedrooms" unoptimized />x{p.bedrooms}{" "}
                                <span> | </span>
                              </a>
                            </li>
                          ) : null}
                          {p.bathrooms ? (
                            <li>
                              <a>
                                <Image src={bath.src} width={bath.width} height={bath.height} alt="Bathrooms" unoptimized />x{p.bathrooms}{" "}
                                <span> | </span>
                              </a>
                            </li>
                          ) : null}
                          {p.garages ? (
                            <li>
                              <a>
                                <Icon icon={faCar} title="Car spaces" /> x{p.garages} <span> | </span>
                              </a>
                            </li>
                          ) : null}
                          {Number(p.buildingArea) ? (
                            <li>
                              <a>
                                <Image src={sq.src} width={sq.width} height={sq.height} alt="Building area" unoptimized />
                                {Math.trunc(Number(p.buildingArea))} m<sup>2</sup>
                              </a>
                            </li>
                          ) : null}
                        </ul>
                        <div className="space14" />
                        <ul>
                          <li>
                            <a>
                              <Svg name="pinLine" /> {p.address}
                            </a>
                          </li>
                          <li />
                        </ul>
                      </div>
                    </div>
                  </div>

                  {minis.length ? (
                    <>
                      <div className="space32" />
                      <OwlCarousel
                        className="property-details-slider"
                        label="More photos"
                        responsive={{ 0: 1, 600: 2, 1000: 3 }}
                        margin={30}
                        nav={false}
                        dots
                        timeout={5000}
                      >
                        {minis.map((m, k) => (
                          <div className="img1" key={k}>
                            <Image src={m.src} width={m.width} height={m.height} alt={`${p.title} — extra photo ${k + 1}`} sizes="(max-width: 600px) 100vw, 300px" />
                          </div>
                        ))}
                      </OwlCarousel>
                    </>
                  ) : null}

                  {p.title || p.description ? (
                    <>
                      <div className="space32" />
                      <div className="bg1">
                        <h2 className="h4-like">{p.title || "Property Details"}</h2>
                        <div className="space30" />
                        <div className="property-description" dangerouslySetInnerHTML={{ __html: descriptionHtml(p.description) }} />
                      </div>
                    </>
                  ) : null}

                  {p.amenities.length ? (
                    <>
                      <div className="space32" />
                      <div className="bg1">
                        <h3>{p.typeName} Property Amenities</h3>
                        <div className="space12" />
                        <div className="row">
                          {p.amenities.map((a) => {
                            const ic = faFromClass(a.icon);
                            return (
                              <div className="col-lg-6 col-md-6" key={a.id}>
                                <div className="list-box">
                                  <div className="text">
                                    {ic ? <Icon icon={ic} /> : null}
                                    <p>{a.name}</p>
                                  </div>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  ) : null}

                  {video ? (
                    <>
                      <div className="space32" />
                      <div className="bg1">
                        <h3>Play Video</h3>
                        <div className="space32" />
                        <VideoBlock {...video} poster="/website/assets/img/all-images/properties/property-img33.png" />
                      </div>
                    </>
                  ) : null}

                  {p.models3d.length ? (
                    <>
                      <div className="space32" />
                      <div className="bg1">
                        <h3>Explore in 3D</h3>
                        <div className="space32" />
                        <Tour3D
                          title={p.title}
                          models={p.models3d}
                          cover={
                            banners[0] ? (
                              <Image src={banners[0].src} width={banners[0].width} height={banners[0].height} alt="" sizes="(max-width: 991px) 100vw, 800px" />
                            ) : null
                          }
                        />
                      </div>
                    </>
                  ) : null}

                  <div className="space32" />
                  <div className="bg1">
                    <h3>Map Locations</h3>
                    <div className="space32" />
                    <div className="map-section">
                      <iframe
                        title={`Map of ${p.address}`}
                        src={`https://www.google.com/maps?q=${encodeURIComponent(`${p.latitude},${p.longitude}`)}&z=15&output=embed`}
                        width="100%"
                        height="450"
                        style={{ border: 0 }}
                        loading="lazy"
                        referrerPolicy="no-referrer-when-downgrade"
                        allowFullScreen
                      />
                      <div className="space12" />
                      <div className="list" style={{ display: "inline" }}>
                        <ul className="m-0">
                          <li>
                            <span>Address:</span>
                            <div>{p.address}</div>
                          </li>
                          <li>
                            <span>City:</span>
                            <div>{p.suburb?.city ?? ""}</div>
                          </li>
                        </ul>
                        <ul className="m-0">
                          <li>
                            <span>Postal Code:</span>
                            <div>{p.suburb?.postcode ?? ""}</div>
                          </li>
                          <li>
                            <span>Area Name:</span>
                            <div>{p.suburb?.name ?? ""}</div>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>

                  {view360 ? (
                    <>
                      <div className="space32" />
                      <div className="bg1">
                        <h3>Explore 360° View</h3>
                        <div className="space32" />
                        <Rotate360 rotateIcon={<Image src={rotate.src} width={rotate.width} height={rotate.height} alt="" unoptimized />}>
                          <Image
                            src={view360.src}
                            width={view360.width}
                            height={view360.height}
                            alt="360° view — drag to turn"
                            sizes="(max-width: 991px) 100vw, 860px"
                            draggable={false}
                            style={{ display: "block", width: "100%", height: "auto" }}
                          />
                        </Rotate360>
                      </div>
                    </>
                  ) : null}

                  {plans.length ? (
                    <>
                      <div className="space32" />
                      <h3>Floor Plans</h3>
                      <FloorPlans>
                        {plans.map((f, k) => (
                          <Image key={k} src={f.src} width={f.width} height={f.height} alt={`Floor plan ${k + 1}`} sizes="(max-width: 991px) 100vw, 860px" />
                        ))}
                      </FloorPlans>
                    </>
                  ) : null}
                </div>
              </div>

              <div className="col-lg-4">
                <div className="all-side-details">
                  <div className="details-siderbar2">
                    <h2 className="h4-like">Contact Seller</h2>
                    <div className="space24" />
                    <InquiryForm action={sendInquiry.bind(null, p.slug)} sourcePage={`${SITE}/property/${p.slug}`}>
                      {p.agents.length ? (
                        <AgentSlider>
                          {p.agents.map((a) => {
                            const img = media(a.imagePath, a.imageCdn);
                            return (
                              <div className="personal-info" key={a.id}>
                                <div className="img1">
                                  {img ? <Image src={img.src} width={img.width} height={img.height} alt={a.firstName} sizes="100px" /> : null}
                                </div>
                                <div className="content">
                                  <a>
                                    {a.firstName} {a.lastName}
                                  </a>
                                  {a.email ? (
                                    <a href={`mailto:${a.email}`}>
                                      <Svg name="mail" />
                                      {a.email}
                                    </a>
                                  ) : null}
                                  {a.phone ? (
                                    <a href={`tel:${a.phone.replace(/\s+/g, "")}`}>
                                      <Svg name="phoneLine" />
                                      {a.phone}
                                    </a>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </AgentSlider>
                      ) : null}
                    </InquiryForm>
                  </div>
                </div>

                {p.inspections.length || p.auctions.length ? (
                  <div className="all-side-details mt-4">
                    <div className="details-siderbar2">
                      {p.inspections.length ? (
                        <>
                          <h2 className="h4-like">Inspection</h2>
                          <div className="space10" />
                          {p.inspections.map((i) => (
                            <div key={i.id}>
                              <p>
                                <time dateTime={isoLocal(i.startsAt)}>{dayMonth(i.startsAt)}</time>
                              </p>
                              <p className="mb-3">
                                {weekday(i.startsAt)}, {time12(i.startsAt)}
                                {i.endsAt ? ` - ${time12(i.endsAt)}` : ""}
                              </p>
                            </div>
                          ))}
                        </>
                      ) : null}
                      {p.auctions.length ? (
                        <>
                          <h2 className="h4-like mt-4">Auction</h2>
                          <div className="space10" />
                          {p.auctions.map((a) => (
                            <div key={a.id}>
                              <p>
                                <time dateTime={isoLocal(a.auctionAt)}>{dayMonth(a.auctionAt)}</time>
                              </p>
                              <p className="mb-3">
                                {weekday(a.auctionAt)}, {time12(a.auctionAt)}
                              </p>
                            </div>
                          ))}
                        </>
                      ) : null}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}