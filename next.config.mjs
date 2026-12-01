// next.config.mjs

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  experimental: {
    // The trimmed theme CSS is ~14 KB gzipped: put it straight into the HTML (no render-blocking CSS request).
    inlineCss: false,
    // admin uploads (photos, property videos) go through server actions; the default limit is 1 MB
    serverActions: { bodySizeLimit: "50mb" },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [390, 640, 768, 1024, 1280, 1600, 1920],
    imageSizes: [64, 128, 256, 384],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    // Hosts found in the database: VaultRE listing photos, the old site's CDN and the old site itself.
    remotePatterns: [
      { protocol: "https", hostname: "propertyphotos.vaultre.com.au" },
      { protocol: "https", hostname: "img.kielerbrown.com.au" },
      { protocol: "https", hostname: "kbrealty.com.au" },
      { protocol: "https", hostname: "www.kbrealty.com.au" },
      // Vercel Blob (admin uploads, src/lib/storage.js)
      { protocol: "https", hostname: "*.public.blob.vercel-storage.com" },
      ...(process.env.VERCEL_BLOB_API_URL ? [{ protocol: "http", hostname: "localhost" }] : []),
      // the upload bucket's public address (src/lib/storage.js), when one is set
      ...(process.env.S3_PUBLIC_URL ? [{ protocol: new URL(process.env.S3_PUBLIC_URL).protocol.replace(":", ""), hostname: new URL(process.env.S3_PUBLIC_URL).hostname }] : []),
    ],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      {
        // admin panel and login: never in search results, never cached by browsers
        source: "/(admin|kb-admin)/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/kb-admin",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      {
        source: "/website/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
