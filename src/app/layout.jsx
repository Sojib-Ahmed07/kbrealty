// src/app/layout.jsx
// Root layout shared by the website and the admin panel: <html>, <body>, font, site-wide metadata.
// The website's header / footer / CSS live in app/(site)/layout.jsx, the admin's sidebar in app/admin/layout.jsx.
import { inter } from "./fonts";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Kieler Brown Realty | A Leading Real Estate Company",
    template: "Kieler Brown Realty | %s",
  },
  description:
    "Kieler Brown Realty — residential and commercial sales, rentals and property management in Melbourne's west. Buy, sell or rent with local experts.",
  applicationName: "Kieler Brown Realty",
  openGraph: { type: "website", siteName: "Kieler Brown Realty", locale: "en_AU" },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

// Turns animations on before the first paint (no flash), but never for reduced-motion visitors;
// scroll animations ([data-aos]) stay off on phones, like the old site.
const animBoot = `(function(d){try{if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;var c=d.documentElement.classList;c.add('js-anim');if(innerWidth>=768&&!/Mobi|Android|iP(hone|od)/i.test(navigator.userAgent))c.add('aos-on')}catch(e){}})(document)`;

export default function RootLayout({ children }) {
  return (
    <html lang="en-AU" className={inter.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: animBoot }} />
      </head>
      <body className="homepage1-body">{children}</body>
    </html>
  );
}
