// src/app/page.jsx
// Home page — same sections and order as the old website/index.blade.php.
import { Fragment } from "react";
import Image from "next/image";
import HeroSlider from "@/components/home/hero-slider";
import SearchBar from "@/components/ui/search-bar";
import PropertyCard from "@/components/ui/property-card";
import { AboutSection, CommunitySection, CustomerReview, TeamSection } from "@/components/ui/sections";
import { ThemeBtn } from "@/components/ui/svg";
import { getHomeData } from "@/lib/queries/home";
import { getSiteData } from "@/lib/queries/site";
import { media } from "@/lib/media";
import { siteLink } from "@/lib/format";

// Rebuilt at most every 10 minutes (and straight away when the admin saves — later batch).
export const revalidate = 600;

export const metadata = {
  title: "Home",
  alternates: { canonical: "/" },
};

function SellStep({ path, cdn, text, link, duration }) {
  const img = media(path, cdn);
  return (
    <div className="col-lg-4 col-md-6" data-aos="zoom-in" data-aos-duration={duration}>
      <div className="project-featured-box">
        <div className="img1">
          {img ? (
            <Image src={img.src} width={img.width} height={img.height} alt="" sizes="(max-width: 767px) 80vw, 300px" />
          ) : null}
        </div>
        <div className="space40" />
        <div className="btn-area">
          <a href={siteLink(link)}>{text ?? ""}</a>
        </div>
      </div>
    </div>
  );
}

export default async function HomePage() {
  const [home, site] = await Promise.all([getHomeData(), getSiteData()]);
  const { sliders, about, sellStep: s, reviews, team, featured, community, communityItems } = home;

  const slides = sliders.map((item, k) => {
    const img = media(item.imagePath, item.cdnPath);
    return (
      <Fragment key={item.id}>
        {img ? (
          <Image src={img.src} alt="" fill preload={k === 0} loading={k === 0 ? "eager" : "lazy"} fetchPriority={k === 0 ? "high" : "auto"} sizes="100vw" className="hero-img1" />
        ) : null}
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="hero-header-area text-center">
                <h5 role="presentation">{item.title}</h5>
                <div className="space32" />
                <h1>{item.subtitle}</h1>
                <div className="space40" />
                <div className="btn-area1">
                  <ThemeBtn href={siteLink(item.primaryButtonLink)}>{item.primaryButtonText ?? ""}</ThemeBtn>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Fragment>
    );
  });

  return (
    <>
      <HeroSlider slides={slides} />

      <SearchBar types={site.types} className="others-section-area" />

      <AboutSection about={about} />

      {featured.length ? (
        <div className="property-inner-section sp2" style={{ background: "#f8f9fa" }}>
          <div className="container">
            <div className="row">
              <div className="col-lg-12 col-md-12 col-sm-12">
                <div className="property-mapgrid-area">
                  <div className="property-heading heading1 text-center space-margin60" style={{ display: "block" }}>
                    <h5 role="presentation" style={{ background: "white" }}>Featured Properties</h5>
                    <div className="space20" />
                    <h2 className="text-anime-style-3">Our Featured Properties</h2>
                  </div>
                  <div className="space32" />
                  <div className="tab-content" id="pills-tabContent">
                    <div className="tab-pane fade show active" id="pills-home">
                      <div className="row">
                        {featured.map((p) => (
                          <PropertyCard key={p.id} property={p} className="col-xl-3 col-lg-4 col-md-6" />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="project1-section-area sp2">
        <div className="container">
          <div className="row">
            <div className="col-lg-6 m-auto">
              <div className="project-heading heading1 space-margin60 text-center">
                <h5 role="presentation" style={{ background: "var(--ztc-bg-bg-4)", color: "var(--ztc-text-text-1)" }}>{s?.title ?? ""}</h5>
                <div className="space20" />
                <h2 className="text-anime-style-3">{s?.subtitle ?? ""}</h2>
              </div>
            </div>
          </div>
          <div className="row">
            <SellStep path={s?.firstImagePath} cdn={s?.firstImageCdn} text={s?.firstImageButtonText} link={s?.firstImageButtonLink} duration="800" />
            <SellStep path={s?.secondImagePath} cdn={s?.secondImageCdn} text={s?.secondImageButtonText} link={s?.secondImageButtonLink} duration="1000" />
            <SellStep path={s?.thirdImagePath} cdn={s?.thirdImageCdn} text={s?.thirdImageButtonText} link={s?.thirdImageButtonLink} duration="1200" />
          </div>
        </div>
      </div>

      <CustomerReview reviews={reviews} title="feedback" subtitle="A Legacy Of Happy Clients" />

      <TeamSection team={team} title="Experts Behind Kieler Brown Realty" subtitle="Kieler Brown Realty Dream Team" />

      <CommunitySection section={community} items={communityItems} />
    </>
  );
}
