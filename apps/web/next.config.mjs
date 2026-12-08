/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  serverExternalPackages: ['@react-pdf/renderer'],
  transpilePackages: [
    '@bookify/pdf-document',
    '@bookify/shared-types',
    '@bookify/validation',
    '@bookify/translations',
    'lucide-react',
  ],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
};

export default nextConfig;
