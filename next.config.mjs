/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    minimumCacheTTL: 86400,
    formats: ['image/webp'],
  },
}

export default nextConfig
