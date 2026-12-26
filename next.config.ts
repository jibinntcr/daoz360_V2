import type { NextConfig } from 'next';

const omnipostOrigin = process.env.OMNIPOST_FRONTEND_ORIGIN || 'http://127.0.0.1:5173';
const omnipostApiOrigin = process.env.OMNIPOST_API_ORIGIN || 'http://127.0.0.1:8000';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async redirects() {
    return [
      { source: '/home', destination: '/', permanent: true },
      { source: '/home/', destination: '/', permanent: true },
      { source: '/index.html', destination: '/', permanent: true },
      { source: '/privacy', destination: '/privacy-policy', permanent: true },
      { source: '/privacy/', destination: '/privacy-policy', permanent: true },
      { source: '/privacy-policy.html', destination: '/privacy-policy', permanent: true },
      { source: '/privacy-policy/index.html', destination: '/privacy-policy', permanent: true },
      { source: '/terms', destination: '/terms-conditions', permanent: true },
      { source: '/terms/', destination: '/terms-conditions', permanent: true },
      { source: '/terms-conditions.html', destination: '/terms-conditions', permanent: true },
      { source: '/terms-conditions/index.html', destination: '/terms-conditions', permanent: true },
      { source: '/pricing.html', destination: '/pricing', permanent: true },
      { source: '/pricing/index.html', destination: '/pricing', permanent: true },
      { source: '/contact.html', destination: '/contact', permanent: true },
      { source: '/contact/index.html', destination: '/contact', permanent: true },
      { source: '/social/login', destination: '/login', permanent: false },
      { source: '/social/register', destination: '/register', permanent: false },
      { source: '/professor-toolkit', destination: '/professors-toolkit', permanent: true },
      { source: '/professors-toolkit/', destination: '/professors-toolkit', permanent: true },
    ];
  },
  async rewrites() {
    return [
      {
        source: '/omnipost',
        destination: `${omnipostOrigin}/omnipost/index.html`,
      },
      {
        source: '/omnipost/:path*',
        destination: `${omnipostOrigin}/omnipost/:path*`,
      },
      {
        source: '/omnipost-api/:path*',
        destination: `${omnipostApiOrigin}/api/:path*`,
      },
      {
        source: '/auth/:path*',
        destination: `${omnipostApiOrigin}/auth/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${omnipostApiOrigin}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
