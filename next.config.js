/** @type {import('next').NextConfig} */
const standalone = process.env.SUBNETLAB_OUTPUT === "standalone";

const nextConfig = {
  // Full-stack Next.js server mode supports API routes (/api/*) and Vercel deployment.
  // Set SUBNETLAB_OUTPUT=standalone for Docker image builds.
  output: standalone ? "standalone" : undefined,
  basePath: process.env.NEXT_PUBLIC_BASE_PATH ?? "",
  trailingSlash: false,
};

module.exports = nextConfig;
