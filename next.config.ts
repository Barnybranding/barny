import type { NextConfig } from "next";

// Content-Security-Policy: the browser may only load code, images and data from
// the places this site actually uses. Limits what injected script could do.
const isDev = process.env.NODE_ENV !== "production";
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' ${isDev ? "'unsafe-eval' " : ""}https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://res.cloudinary.com",
  "font-src 'self' data:",
  "connect-src 'self' https://yrazvsrgiawfdhsailyj.supabase.co wss://yrazvsrgiawfdhsailyj.supabase.co https://api.cloudinary.com https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(process.env.VERCEL ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    loader: "custom",
    loaderFile: "./src/lib/cloudinary-loader.ts",
  },
  // The staff area lives on its own address. admin.barny.online/ opens the
  // console. On the public site /admin does not exist at all (a plain 404),
  // so the old address gives nothing away.
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", has: [{ type: "host", value: "admin.barny.online" }], destination: "/admin" },
        { source: "/admin/:path*", has: [{ type: "host", value: "(www\\.)?barny\\.online|barny\\.vercel\\.app" }], destination: "/page-that-does-not-exist" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [
      { source: "/barny-ordering-site.html", destination: "/", permanent: true },
      { source: "/index.html", destination: "/", permanent: true },
      // Old portal addresses (still linked from emails and bookmarks).
      { source: "/account/login.html", destination: "/account/login", permanent: true },
      { source: "/account/register.html", destination: "/account/register", permanent: true },
      { source: "/account/reset-password.html", destination: "/account/reset-password", permanent: true },
      { source: "/account/dashboard.html", destination: "/account", permanent: true },
      { source: "/account/order.html", has: [{ type: "query", key: "id", value: "(?<id>.+)" }], destination: "/account/orders/:id", permanent: true },
      { source: "/account/order.html", destination: "/account", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
