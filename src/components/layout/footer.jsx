// src/components/layout/footer.jsx
// CTA band + footer, same markup as the old cta.blade.php / footer.blade.php.
import Image from "next/image";
import Link from "next/link";
import { faFacebookF, faInstagram, faLinkedinIn, faYoutube } from "@fortawesome/free-brands-svg-icons";
import Icon from "@/components/ui/icon";
import { Svg } from "@/components/ui/svg";
import { media } from "@/lib/media";
import { siteLink } from "@/lib/format";

export function Cta({ cta }) {
  const bg = media(cta?.imagePath, cta?.imageCdn);
  return (
    <div className="cta1-section-area">
      <div className="container">
        <div className="row">
          <div className="col-lg-12">
            <div className="cta-bg-area cta-bg-image">
              {bg ? (
                <Image src={bg.src} alt="" fill sizes="(max-width: 1400px) 100vw, 1320px" className="cta-bg-img" />
              ) : null}
              <div className="row align-items-center">
                <div className="col-lg-5">
                  <div className="cta-header">
                    <h2 className="text-anime-style-3">{cta?.title ?? ""}</h2>
                    <div className="space16" />
                    <p data-aos="fade-left" data-aos-duration="1000">
                      {cta?.description ?? ""}
                    </p>
                  </div>
                </div>
                <div className="col-lg-2" />
                <div className="col-lg-5" data-aos="zoom-in" data-aos-duration="1000">
                  <div className="btn-area1 text-center">
                    <Link href={siteLink(cta?.buttonLink)} className="cta-outline-white">
                      {cta?.buttonText ?? ""}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Footer({ company }) {
  const logo = media(company?.footerLogoPath, company?.footerLogoCdn) || media(company?.logoPath, company?.logoCdn);
  const socials = [
    [company?.facebookLink, faFacebookF, "Facebook"],
    [company?.linkedinLink, faLinkedinIn, "LinkedIn"],
    [company?.instagramLink, faInstagram, "Instagram"],
    [company?.youtubeLink, faYoutube, "YouTube"],
  ].filter(([href]) => href);
  return (
    <footer className="footer1-section-area">
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-logoarea">
              {logo ? (
                <Image src={logo.src} width={logo.width} height={logo.height} alt="Kieler Brown Realty" sizes="170px" />
              ) : null}
              <div className="space24" />
              <p>{company?.about ?? ""}</p>
              <div className="space24" />
              <ul>
                {socials.map(([href, icon, label]) => (
                  <li key={label}>
                    <a href={href} aria-label={label} target="_blank" rel="noopener noreferrer">
                      <Icon icon={icon} />
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div>
            <div className="footer-content">
              <h3 style={{ color: "var(--ztc-text-text-4)" }}>Quick Links</h3>
              <div className="space4" />
              <ul>
                <li>
                  <Link href="/">Home</Link>
                </li>
                <li>
                  <Link href="/about-us">About Us</Link>
                </li>
                <li>
                  <Link href="/contact-us">Contact Us</Link>
                </li>
              </ul>
            </div>
          </div>

          <div>
            <div className="footer-content2">
              <h3 style={{ color: "var(--ztc-text-text-4)" }}>Contact Us</h3>
              <div className="space4" />
              <ul className="footer-contact-list">
                <li>
                  <a href={`tel:${(company?.phone ?? "").replace(/\s+/g, "")}`}>
                    <Svg name="phone" gold />
                    <span>{company?.phone ?? ""}</span>
                  </a>
                </li>
                <li>
                  <a>
                    <Svg name="pin" gold />
                    <span>{company?.addressLine1 ?? ""}</span>
                  </a>
                </li>
                {company?.addressLine2 ? (
                  <li>
                    <a>
                      <Svg name="pin" gold />
                      <span>{company.addressLine2}</span>
                    </a>
                  </li>
                ) : null}
                <li>
                  <a href={`mailto:${company?.email ?? ""}`}>
                    <Svg name="mail" gold />
                    <span>{company?.email ?? ""}</span>
                  </a>
                </li>
                <li>
                  <a href={company?.website || "#"} target="_blank" rel="noopener">
                    <Svg name="globe" gold />
                    <span>{company?.website ?? ""}</span>
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div>
            <div className="instagram-posts">
              <h3 style={{ color: "var(--ztc-text-text-4)" }}>Instagram Posts</h3>
              <div className="space8" />
              <div className="row" />
            </div>
          </div>
        </div>
        <div className="space60" />
        <div className="row">
          <div className="col-lg-12">
            <div className="copyright text-center">
              <p>©Copyright {new Date().getFullYear()} - Kieler Brown Realty. All Right Reserved</p>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
