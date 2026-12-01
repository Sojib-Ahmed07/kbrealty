// src/components/layout/header.jsx
// Desktop header (top bar + logo + menu + search button + View Listing), the search pop-up and the mobile header /
// sidebar. Same markup and classes as the old Blade layout; the clicks are handled by site-behaviors.jsx.
import Image from "next/image";
import Link from "next/link";
import { faAngleDown, faXmark } from "@fortawesome/free-solid-svg-icons";
import { faFacebookF, faInstagram, faLinkedinIn, faYoutube } from "@fortawesome/free-brands-svg-icons";
import Icon from "@/components/ui/icon";
import { BtnArrows, Svg } from "@/components/ui/svg";
import { media } from "@/lib/media";

function menus(categories) {
  return {
    buy: [
      ...categories.map((c) => ({ href: `/buy/${c.slug}`, label: c.name })),
      { href: "/inspection-times", label: "Inspection Times" },
      { href: "/auction-times", label: "Auction Times" },
    ],
    sell: [
      { href: "/request-an-appraisal?type=sale", label: "Request An Appraisal" },
      { href: "/recently-sold", label: "Recently Sold" },
      { href: "/selling-with-kb", label: "Selling With KB" },
    ],
    rent: [
      ...categories.map((c) => ({ href: `/rent/${c.slug}`, label: c.name })),
      { href: "/request-an-appraisal?type=rent", label: "Request An Appraisal" },
      { href: "/leasing-with-kb", label: "Leasing With KB" },
      { href: "/maintenance-request", label: "Maintenance Request" },
    ],
  };
}

function Logo({ company, sizes = "170px" }) {
  const logo = media(company?.logoPath, company?.logoCdn);
  if (!logo) return null;
  return (
    <Image
      src={logo.src}
      width={logo.width}
      height={logo.height}
      alt={`${company?.name || "Kieler Brown"} Realty`}
      sizes={sizes}
      loading="eager"
    />
  );
}

export function HeaderSearch() {
  return (
    <>
      <div className="header-search-form-wrapper" role="dialog" aria-modal="true" aria-label="Search properties">
        <button type="button" className="tx-search-close tx-close" aria-label="Close search">
          <Icon icon={faXmark} />
        </button>
        <div className="header-search-container">
          <form action="/property-text-search" method="GET" className="search-form" role="search">
            <label htmlFor="header-search" className="visually-hidden">
              Search properties
            </label>
            <input
              id="header-search"
              type="search"
              className="search-field"
              placeholder="Search …"
              name="q"
              required
              autoComplete="off"
            />
            <button type="submit" className="search-submit" aria-label="Search">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                <path
                  d="M13.7955 13.8111L19 19M16 8.5C16 12.6421 12.6421 16 8.5 16C4.35786 16 1 12.6421 1 8.5C1 4.35786 4.35786 1 8.5 1C12.6421 1 16 4.35786 16 8.5Z"
                  stroke="#030E0F"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </form>
        </div>
      </div>
      <div className="body-overlay" />
    </>
  );
}

export function Header({ company, categories }) {
  const m = menus(categories);
  const drop = (label, items) => (
    <li>
      <a href="#" className="plus" data-menu-toggle aria-haspopup="true">
        {label} <Icon icon={faAngleDown} />
      </a>
      <ul className="dropdown-padding">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href}>{it.label}</Link>
          </li>
        ))}
      </ul>
    </li>
  );
  return (
    <header>
      <div className="header-area homepage1 header header-sticky d-none d-lg-block" id="header">
        <div className="container">
          <div className="row">
            <div className="col-lg-12">
              <div className="header-top-area">
                <ul className="header-content">
                  <li>
                    <a href={company?.email ? `mailto:${company.email}` : undefined}>
                      <Svg name="mail" gold /> {company?.email ?? ""}
                    </a>{" "}
                    <span aria-hidden="true"> | </span>
                  </li>
                  <li>
                    <a href={`tel:${(company?.phone ?? "").replace(/\s+/g, "")}`}>
                      <Svg name="phone" gold /> {company?.phone ?? ""}
                    </a>
                    <span aria-hidden="true"> | </span>
                  </li>
                  <li className="header-address">
                    <a>
                      <Svg name="pin" gold /> {company?.addressLine1 ?? ""}
                    </a>
                  </li>
                  {company?.addressLine2 ? (
                    <li className="header-address">
                      <a>
                        <Svg name="pin" gold /> {company.addressLine2}
                      </a>
                    </li>
                  ) : null}
                </ul>
                <ul className="list-content" />
              </div>
              <div className="header-elements">
                <div className="site-logo">
                  <Link href="/" aria-label="Kieler Brown Realty home">
                    <Logo company={company} />
                  </Link>
                </div>
                <nav className="main-menu" aria-label="Main">
                  <ul>
                    <li>
                      <Link href="/" className="plus">
                        Home
                      </Link>
                    </li>
                    {drop("Buy", m.buy)}
                    {drop("Sell", m.sell)}
                    {drop("Rent", m.rent)}
                  </ul>
                </nav>
                <div className="btn-area">
                  <div className="search-icon header__search header-search-btn">
                    <a href="#" role="button" aria-label="Open search">
                      <Svg name="search" />
                    </a>
                  </div>
                  <Link href="/property-list?type=" className="theme-btn1">
                    View Listing <BtnArrows />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export function MobileHeader({ company, categories }) {
  const m = menus(categories);
  const sub = (label, items) => (
    <li className="has-sub hash-has-sub">
      <button type="button" className="submenu-button" aria-expanded="false" aria-label={`Show ${label} menu`}>
        <em />
      </button>
      <a href="#" className="hash-nav" data-menu-toggle>
        {label}
      </a>
      <ul className="sub-menu">
        {items.map((it) => (
          <li key={it.href}>
            <Link href={it.href} className="hash-nav">
              {it.label}
            </Link>
          </li>
        ))}
      </ul>
    </li>
  );
  const socials = [
    [company?.facebookLink, faFacebookF, "Facebook"],
    [company?.instagramLink, faInstagram, "Instagram"],
    [company?.linkedinLink, faLinkedinIn, "LinkedIn"],
    [company?.youtubeLink, faYoutube, "YouTube"],
  ];
  return (
    <>
      <div className="mobile-header mobile-header1 d-block d-lg-none">
        <div className="container-fluid">
          <div className="col-12">
            <div className="mobile-header-elements">
              <div className="mobile-logo">
                <Link href="/" aria-label="Kieler Brown Realty home">
                  <Logo company={company} />
                </Link>
              </div>
              <div className="mobile-right d-flex gap-1 align-items-center">
                <button type="button" className="mobile-nav-icon dots-menu" aria-label="Open menu" aria-expanded="false">
                  <Svg name="menu" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="mobile-sidebar mobile-sidebar1" aria-label="Menu">
        <div className="logosicon-area">
          <div className="logos">
            <Logo company={company} />
          </div>
          <button type="button" className="menu-close" aria-label="Close menu">
            <Svg name="close" />
          </button>
        </div>
        <div className="mobile-nav mobile-nav1">
          <ul className="mobile-nav-list nav-list1">
            <li>
              <Link href="/" className="hash-nav">
                Home{" "}
              </Link>
            </li>
            {sub("Buy", m.buy)}
            {sub("Sell", m.sell)}
            {sub("Rent", m.rent)}
          </ul>

          <div className="allmobilesection">
            <Link href="/contact-us" className="theme-btn1">
              Contact Us <BtnArrows />
            </Link>
            <div className="single-footer">
              <h3>Contact Info</h3>
              <div className="footer1-contact-info">
                <div className="contact-info-single">
                  <div className="contact-info-icon">
                    <Svg name="phone" />
                  </div>
                  <div className="contact-info-text">
                    <a href={`tel:${(company?.phone ?? "").replace(/\s+/g, "")}`}>{company?.phone ?? ""}</a>
                  </div>
                </div>
                <div className="contact-info-single">
                  <div className="contact-info-icon">
                    <Svg name="mail" />
                  </div>
                  <div className="contact-info-text">
                    <a href={`mailto:${company?.email ?? ""}`}>{company?.email ?? ""}</a>
                  </div>
                </div>
                <div className="single-footer">
                  <h3>Our Location</h3>
                  {[company?.addressLine1, company?.addressLine2].filter(Boolean).map((line) => (
                    <div className="contact-info-single" key={line}>
                      <div className="contact-info-icon">
                        <Svg name="pin" />
                      </div>
                      <div className="contact-info-text">
                        <a>{line}</a>
                      </div>
                    </div>
                  ))}
                </div>
                <div className="single-footer">
                  <h3>Social Links</h3>
                  <div className="social-links-mobile-menu">
                    <ul>
                      {socials.map(([href, icon, label]) => (
                        <li key={label}>
                          <a href={href || "#"} aria-label={label} target={href ? "_blank" : undefined} rel="noopener noreferrer">
                            <Icon icon={icon} />
                          </a>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
