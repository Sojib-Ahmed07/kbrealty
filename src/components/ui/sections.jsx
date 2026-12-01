// src/components/ui/sections.jsx
// Sections shared by the home and About Us pages: about block, testimonials, team, community.
// Same markup and classes as the old Blade components.
import Image from "next/image";
import { media } from "@/lib/media";
import { limit, siteLink } from "@/lib/format";
import { ThemeBtn } from "@/components/ui/svg";
import TestimonialSlider from "@/components/ui/testimonial-slider";

export function AboutSection({ about }) {
  const overlay = media(about?.overlayImagePath, about?.overlayImageCdn);
  const bg = media(about?.backgroundImagePath, about?.backgroundImageCdn);
  return (
    <div className="about1-section-area sp1">
      <div className="container">
        <div className="row align-items-center">
          <div className="col-lg-6">
            <div className="about-images-area">
              <div className="img2 image-anime reveal">
                {overlay ? (
                  <Image src={overlay.src} width={overlay.width} height={overlay.height} alt="" sizes="(max-width: 991px) 70vw, 380px" />
                ) : null}
              </div>
              <div className="img1 image-anime reveal">
                {bg ? (
                  <Image src={bg.src} width={bg.width} height={bg.height} alt="" sizes="(max-width: 991px) 90vw, 520px" />
                ) : null}
              </div>
            </div>
          </div>
          <div className="col-lg-1" />
          <div className="col-lg-5">
            <div className="about-heading heading1">
              <h5 role="presentation" data-aos="fade-left" data-aos-duration="800" style={{ background: "#f8f9fa" }}>
                {about?.title ?? ""}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{about?.subtitle ?? ""}</h2>
              <div className="space18" />
              <p data-aos="fade-left" data-aos-duration="900">
                {about?.description ?? ""}
              </p>
              <div className="space32" />
              <div className="counter-boxes" data-aos="fade-left" data-aos-duration="1000">
                <div className="row">
                  <div className="col-lg-4 col-md-4 col-6">
                    <div className="counter-boxarea text-center">
                      <h2>
                        <span className="counter">{about?.noOfPropertySold ?? 0}</span>K
                      </h2>
                      <div className="space12" />
                      <p>Homes Sold</p>
                    </div>
                  </div>
                  <div className="col-lg-4 col-md-4 col-6">
                    <div className="counter-boxarea text-center">
                      <h2>
                        <span className="counter">{about?.noOfHappyClient ?? 0}</span>K
                      </h2>
                      <div className="space12" />
                      <p>Happy Client</p>
                    </div>
                  </div>
                  <div className="col-lg-4 col-md-4 col-6">
                    <div className="space20 d-md-none d-block" />
                    <div className="counter-boxarea text-center">
                      <h2>
                        <span className="counter">{about?.satisfactionRate ?? 0}</span>%
                      </h2>
                      <div className="space12" />
                      <p>Satisfaction Rate</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="space32" />
              <div className="btn-area1" data-aos="fade-left" data-aos-duration="1100">
                <ThemeBtn href={siteLink(about?.buttonLink)}>{about?.buttonText ?? ""}</ThemeBtn>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CustomerReview({ reviews, title, subtitle }) {
  return (
    <div className="testimonial1-section-area sp1" style={{ background: "#f8f9fa" }}>
      <div className="container">
        <div className="row">
          <div className="col-lg-6">
            <div className="testimonial-header space-margin60 heading1">
              <h5 role="presentation" data-aos="fade-left" style={{ background: "white", color: "var(--ztc-bg-bg-3)" }} data-aos-duration="800">
                {title}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{subtitle}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          <div className="col-lg-12">
            <div className="testimonialmain-slider">
              <div className="row align-items-center">
                <div className="images-area2 slider2" />
                <div className="col-lg-12">
                  {reviews.length ? (
                    <TestimonialSlider>
                      {reviews.map((r) => (
                        <div key={r.id}>
                          <div className="space16" />
                          <p>{limit(r.message, 200)}</p>
                          <div className="space32" />
                          <div className="test-images">
                            <div className="auhtor-area">
                              <div className="text">
                                <a>{r.name}</a>
                                <div className="space10" />
                                <p>{r.designation}</p>
                                {r.institutionName ? (
                                  <>
                                    <br />
                                    <p>{r.institutionName}</p>
                                  </>
                                ) : null}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </TestimonialSlider>
                  ) : null}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function TeamSection({ team, title, subtitle }) {
  return (
    <div className="team1-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-6 m-auto">
            <div className="team-header heading1 space-margin60 text-center">
              <h5 role="presentation" data-aos="fade-left" style={{ background: "#f8f9fa", color: "var(--ztc-bg-bg-3)" }} data-aos-duration="800">
                {title}
              </h5>
              <div className="space20" />
              <h2 className="text-anime-style-3">{subtitle}</h2>
            </div>
          </div>
        </div>
        <div className="row">
          {team.map((m) => {
            const img = media(m.imagePath, m.imageCdn);
            const name = `${m.firstName} ${m.lastName}`;
            return (
              <div className="col-lg-3 col-md-6" data-aos="zoom-out" data-aos-duration="800" key={m.id}>
                <div className="team-widget-boxarea">
                  <div className="img1 image-anime">
                    {img ? (
                      <Image
                        src={img.src}
                        width={img.width}
                        height={img.height}
                        alt={name}
                        sizes="(max-width: 767px) 90vw, (max-width: 991px) 45vw, 300px"
                      />
                    ) : null}
                  </div>
                  <div className="space24" />
                  <div className="content-area">
                    <a>{name}</a>
                    <div className="space14" />
                    <p>{m.designation ?? ""}</p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function CommunitySection({ section, items }) {
  if (!section?.isActive) return null;
  const visible = items.map((it) => ({ ...it, img: media(it.imagePath, it.imageCdn) })).filter((it) => it.img);
  return (
    <div className="community1-section-area sp2">
      <div className="container">
        <div className="row">
          <div className="col-lg-8 m-auto">
            <div className="heading1 text-center">
              {section.eyebrow ? (
                <>
                  <h5 role="presentation" data-aos="fade-left" data-aos-duration="800" style={{ background: "#fff", color: "var(--ztc-bg-bg-3)" }}>
                    {section.eyebrow}
                  </h5>
                  <div className="space20" />
                </>
              ) : null}
              {section.title ? <h2 className="text-anime-style-3">{section.title}</h2> : null}
              {section.subtitle ? (
                <>
                  <div className="space16" />
                  <h3 className="community-subtitle" data-aos="fade-up" data-aos-duration="900">
                    {section.subtitle}
                  </h3>
                </>
              ) : null}
              {section.description ? (
                <>
                  <div className="space16" />
                  <p data-aos="fade-up" data-aos-duration="1000">
                    {section.description}
                  </p>
                </>
              ) : null}
            </div>
          </div>
        </div>
        {visible.length ? (
          <>
            <div className="space30" />
            {section.itemsHeading ? (
              <>
                <div className="row">
                  <div className="col-12 text-center">
                    <h4 className="community-items-heading" data-aos="fade-up" data-aos-duration="800">
                      {section.itemsHeading}
                    </h4>
                  </div>
                </div>
                <div className="space30" />
              </>
            ) : null}
            <div className="row g-4">
              {visible.map((it) => {
                const inner = (
                  <>
                    <div className="community-item-logo">
                      <Image
                        src={it.img.src}
                        width={it.img.width}
                        height={it.img.height}
                        alt={it.title || "Community partner logo"}
                        sizes="(max-width: 991px) 45vw, 300px"
                      />
                    </div>
                    {it.title ? <div className="community-item-title">{it.title}</div> : null}
                  </>
                );
                return (
                  <div className="col-lg-3 col-6" data-aos="zoom-in" data-aos-duration="800" key={it.id}>
                    {it.link ? (
                      <a href={it.link} className="community-item" target="_blank" rel="noopener noreferrer">
                        {inner}
                      </a>
                    ) : (
                      <div className="community-item">{inner}</div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}
