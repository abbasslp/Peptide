import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async redirects() {
    return [
      {
        source: "/shipping-canada",
        destination: "/shipping-toronto",
        permanent: true,
      },
    ];
  },
  async headers() {
    return [
      {
        // Only versioned media (name-vN.ext): bump the version when the file changes.
        source: "/media/:file(.*-v\\d+\\..*)",
        headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
      },
    ];
  },
};

export default nextConfig;
