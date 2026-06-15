import type { NextConfig } from "next";

const apiProxyTarget =
  process.env.API_PROXY_TARGET?.replace(/\/$/, '') ?? 'http://127.0.0.1:8888';

const nextConfig: NextConfig = {
  experimental: {
    viewTransition: true,
  },
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${apiProxyTarget}/api/:path*`,
      },
    ];
  },
  allowedDevOrigins: [
    '*.ngrok-free.dev',
    '*.ngrok-free.app',
    '*.ngrok.io',
  ],
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'd3vtqt24fe9cqo.cloudfront.net',
        pathname: '/store/**',
      },
      {
        protocol: 'https',
        hostname: 'phund-853516498568-us-east-1-an.s3.us-east-1.amazonaws.com',
        pathname: '/store/**',
      },
      {
        protocol: 'https',
        hostname: 'phund-853516498568-us-east-1-an.s3.amazonaws.com',
        pathname: '/store/**',
      },
    ],
  },
};

export default nextConfig;
