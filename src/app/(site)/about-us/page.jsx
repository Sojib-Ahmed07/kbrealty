// src/app/about-us/page.jsx
// About Us (old about-us.blade.php): banner, about block (same as home), mission, about-2 with accordion,
// "what we offer" boxes, team, reviews.
import Image from "next/image";
import PageBanner from "@/components/ui/page-banner";
import Accordion from "@/components/ui/accordion";
import { AboutSection, CustomerReview, TeamSection } from "@/components/ui/sections";
import { Svg, ThemeBtn } from "@/components/ui/svg";
import { getAboutData } from "@/lib/queries/pages";
import { getLatestReviews, getTeam } from "@/lib/queries/home";
import { media } from "@/lib/media";
import { siteLink } from "@/lib/format";
import { descriptionHtml } from "@/lib/sanitize";

export const revalidate = 600;
export const metadata = {
  title: "About Us",
  description: "Meet Kieler Brown Realty — our mission, our services for buying, selling, renting and property management, and the team behind them.",
  alternates: { canonical: "/about-us" },
};

function OfferBox({ icon, title, href, text, button }) {
  const link = siteLink(href);
  return (
    <div className="col-lg-6 col-md-6">
      <div className="offer-boxarea">
        <div className="icons">
          <Svg name={icon} />
        </div>
        <div className="space24" />
        <div className="content">
          <a href={link}>{title}</a>
          <div className="space16" />
          <p>{text ?? ""}</p>
          <div className="space24" />
          <a href={link} className="readmore" aria-label={`${button || "Read more"} — ${title}`}>
            {button ?? ""} <Svg name="arrowUpRight" />
          </a>
        </div>
      </div>
    </div>
  );
}

export default async function AboutPage() {
  const [{ section, mission, about, offer }, team, reviews] = await Promise.all([
    getAboutData(),
    getTeam(),
    getLatestReviews(6),
  ]);
  const missionImg = media(mission?.imagePath, mission?.imageCdn);
  const imgs = [1, 2, 3].map((n) => media(about?.[`image${n}Path`], about?.[`image${n}Cdn`]));
  const offerImg = media(offer?.imagePath, offer?.imageCdn);
  const pic = (m, sizes) => (m ? <Image src={m.src} width={m.width} height={m.height} alt="" sizes={sizes} /> : null);

  return (
    <>
      <PageBanner settingKey="about_us" title="About Us" titleFromSetting />

      <AboutSection about={section} />

      <div
        className="mission-section-area sp1"
        style={{ backgroundImage: "url(/website/assets/img/all-images/bg/bg1.png)", backgroundPosition: "center", backgroundRepeat: "no-repeat", backgroundSize: "cover" }}
      >
        <div className="container">
          <div className="row">
            <div className="col-lg-6 m-auto">
              <div className="heading1 text-center space-margin60">
                <h5 role="presentation">{mission?.title ?? ""}</h5>
                <div className="space20" />
                <h2>{mission?.subtitle ?? ""}</h2>
              </div>
              <div className="space100 d-lg-block d-none" />
            </div>
          </div>
          <div className="row">
            <div className="col-lg-7">
              <div className="vission-mission-box">
                <div dangerouslySetInnerHTML={{ __html: descriptionHtml(mission?.content) }} />
                {mission?.buttonText ? (
                  <>
                    <div className="space32" />
                    <div className="btn-area1">
                      <ThemeBtn href={siteLink(mission.buttonLink)}>{mission.buttonText}</ThemeBtn>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
            <div className="col-lg-5">
              <div className="img1">{pic(missionImg, "(max-width: 991px) 90vw, 520px")}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="about2-section-area sp1">
        <div className="container">
          <div className="row align-items-center">
            <div className="col-lg-7">
              <div className="about-images-area">
                <div className="row align-items-center">
                  <div className="col-lg-6 col-md-6">
                    <div className="img2 image-anime reveal">{pic(imgs[0], "(max-width: 767px) 90vw, 380px")}</div>
                  </div>
                  <div className="col-lg-6 col-md-6">
                    <div className="img1 image-anime reveal">{pic(imgs[1], "(max-width: 767px) 90vw, 380px")}</div>
                    <div className="space30" />
                    <div className="img1 image-anime reveal">{pic(imgs[2], "(max-width: 767px) 90vw, 380px")}</div>
                  </div>
                </div>
              </div>
            </div>
            <div className="col-lg-5">
              <div className="about-heading heading1">
                <h5 role="presentation" data-aos="fade-left" data-aos-duration="800">
                  {about?.title ?? ""}
                </h5>
                <div className="space20" />
                <h2 className="text-anime-style-3">{about?.subtitle ?? ""}</h2>
                <div className="space18" />
                <p data-aos="fade-left" data-aos-duration="900">
                  {about?.description ?? ""}
                </p>
                <Accordion
                  id="accordionExample"
                  items={[
                    { title: "Market Expertise", body: <p>{about?.marketExpertise ?? ""}</p> },
                    { title: "Technology Expertise", body: <p>{about?.technologyExpertise ?? ""}</p> },
                    { title: "Commitment to Excellence", body: <p>{about?.commitmentExcellence ?? ""}</p> },
                  ]}
                />
                {about?.buttonText ? (
                  <>
                    <div className="space32" />
                    <div className="btn-area1">
                      <ThemeBtn href={siteLink(about.buttonLink)}>{about.buttonText}</ThemeBtn>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="offer1-section-area sp1">
        <div className="container">
          <div className="row">
            <div className="col-lg-7 m-auto">
              <div className="heading1 text-center space-margin60">
                <h5 role="presentation">{offer?.title ?? ""}</h5>
                <div className="space20" />
                <h2>{offer?.subtitle ?? ""}</h2>
              </div>
            </div>
          </div>
          <div className="row">
            <div className="col-lg-4">
              <div className="img1">{pic(offerImg, "(max-width: 991px) 90vw, 420px")}</div>
            </div>
            <div className="col-lg-8">
              <div className="row">
                <OfferBox icon="home" title="Buying A Home" href={offer?.buyingButtonLink} text={offer?.buyingDescription} button={offer?.buyingButtonText} />
                <OfferBox icon="houseRoof" title="Selling A Home" href={offer?.sellingButtonLink} text={offer?.sellingDescription} button={offer?.sellingButtonText} />
                <OfferBox icon="key" title="Renting A Home" href={offer?.rentingButtonLink} text={offer?.rentingDescription} button={offer?.rentingButtonText} />
                <OfferBox icon="cog" title="Property Management" href={offer?.propertyButtonLink} text={offer?.propertyDescription} button={offer?.propertyButtonText} />
              </div>
            </div>
          </div>
        </div>
      </div>

      <TeamSection team={team} title="Experts Behind KielerBrown" subtitle="The KielerBrown Dream Team" />
      <CustomerReview reviews={reviews} title="feedback" subtitle="A Legacy Of Happy Clients" />
      <div className="space100 d-lg-block d-none" />
      <div className="space50 d-lg-none d-block" />
    </>
  );
}
