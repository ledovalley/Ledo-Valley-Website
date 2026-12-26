import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    // Put the (small, Tailwind) stylesheet inside each page instead of a
    // separate file the browser must fetch before showing anything.
    // PageSpeed: "Render-blocking requests", about 0.5 s on phones.
    inlineCss: true,
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          // The site can't be shown inside another website's frame (clickjacking).
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
      },
    ],
  },
  async redirects() {
    return [
      {
        source: "/product-page/:slug*",
        destination: "/shop/:slug*",
        permanent: true,
      },
      {
        source: "/contact-us",
        destination: "/contact",
        permanent: true,
      },
      {
        source: "/about-us",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/our-tea",
        destination: "/about",
        permanent: true,
      },
      {
        source: "/_api/:path*",
        destination: "/",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
