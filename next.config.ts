import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Product photos come from Cloudinary or any https link the team pastes, so plain <img> tags are used.
  poweredByHeader: false,
};

export default nextConfig;
