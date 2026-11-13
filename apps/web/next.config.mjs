/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ['@bookify/shared-types', '@bookify/validation', '@bookify/translations'],
  images: {
    domains: ['images.unsplash.com', 'localhost'],
  },
};

export default nextConfig;

