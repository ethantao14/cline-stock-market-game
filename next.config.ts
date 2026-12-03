import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      {
        source: "/draft",
        has: [{ type: "query", key: "mode", value: "informed" }],
        destination: "/draft/informed",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
