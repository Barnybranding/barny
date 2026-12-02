import type { NextConfig } from "next";

const securityHeaders = [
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
      { source: "/admin/login.html", destination: "/admin/login", permanent: true },
      { source: "/admin/index.html", destination: "/admin", permanent: true },
      { source: "/admin/agents.html", destination: "/admin/agents", permanent: true },
      { source: "/admin/catalogue.html", destination: "/admin/catalogue", permanent: true },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
