import type { NextConfig } from "next";

const apiProxyTarget =
  process.env.API_PROXY_TARGET?.replace(/\/$/, '') ?? 'http://127.0.0.1:8888';

const nextConfig: NextConfig = {
  // Bản build tự chứa (.next/standalone) để image Docker nhỏ và chạy bằng `node server.js`.
  output: 'standalone',
  experimental: {
    viewTransition: true,
    // Trình duyệt gọi API qua rewrite /api bên dưới; mặc định 30s là ngắn với
    // các lời gọi AI (tư vấn size, try-on).
    proxyTimeout: 120_000,
  },
  async rewrites() {
    return [
      {
        // Storefront chỉ chuyển tiếp API công khai. /api/admin/* và /api/seed* không đi
        // qua đây (trả 404): CMS gọi thẳng API, trên VPS là qua SSH tunnel.
        source: '/api/:path((?!admin(?:/|$)|seed(?:/|$)).*)',
        destination: `${apiProxyTarget}/api/:path`,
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
