import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* PostCSS handles Tailwind CSS via @tailwindcss/postcss */
};

export default nextConfig;

import('@opennextjs/cloudflare').then(m => m.initOpenNextCloudflareForDev());
