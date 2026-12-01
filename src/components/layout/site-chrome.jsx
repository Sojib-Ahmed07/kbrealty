// src/components/layout/site-chrome.jsx
// Everything around a website page (used by app/(site)/layout.jsx and the 404 page). Loads the website CSS.
import Script from "next/script";
import "@/styles/theme.css"; // theme CSS + src/styles/site.css, built by scripts/build-css.mjs
import { Header, HeaderSearch, MobileHeader } from "@/components/layout/header";
import { Cta, Footer } from "@/components/layout/footer";
import SiteBehaviors from "@/components/layout/site-behaviors";
import { getSiteData } from "@/lib/queries/site";

export async function SiteChrome({ children }) {
  const { company, categories, cta } = await getSiteData();
  return (
    <>
      <a href="#main" className="visually-hidden-focusable">
        Skip to content
      </a>
      <HeaderSearch />
      <Header company={company} categories={categories} />
      <MobileHeader company={company} categories={categories} />
      <main id="main">{children}</main>
      <Cta cta={cta} />
      <Footer company={company} />
      <SiteBehaviors />
      {/* Chat widget the old site loaded (kielerbrownrealty.com) — loads after the page is idle. */}
      <Script
        src="https://kielerbrownrealty.com/widget.js"
        data-widget-key="wgt_pLCp2m3oQjn1boWqABJOjPv7Ju8OUURm"
        strategy="lazyOnload"
      />
    </>
  );
}
