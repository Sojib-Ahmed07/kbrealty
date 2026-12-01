// src/app/fonts.js
// Inter, self-hosted (was loaded from Google Fonts with a render-blocking @import). One variable file, all weights.
import localFont from "next/font/local";

export const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  weight: "100 900",
  style: "normal",
  display: "swap",
  variable: "--font-inter",
  preload: true,
});
