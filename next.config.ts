import type { NextConfig } from "next";

const config: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          // Family areas and previews are not for indexing.
          { key: "X-Robots-Tag", value: process.env.NODE_ENV === "production" && process.env.ALLOW_INDEXING === "true" ? "all" : "noindex, nofollow" },
        ],
      },
    ];
  },
};
export default config;
