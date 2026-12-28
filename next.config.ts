import type { NextConfig } from "next";

const apiProxyTarget =
  process.env.API_PROXY_TARGET?.replace(/\/$/, '') ?? 'http://127.0.0.1:8888';

// Kho ảnh của cửa hàng: ảnh upload nằm trên đĩa máy chủ, phục vụ tại {origin}/media
// (production: Caddy; dev: API tại localhost:8888). Giá trị cố định lúc build.
const mediaBase = new URL(
  process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, '') || 'http://localhost:8888/media',
);
const mediaIsLocal = ['localhost', '127.0.0.1'].includes(mediaBase.hostname);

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
    // Chỉ khi kho ảnh là máy dev: Next 16 mặc định chặn tối ưu ảnh từ IP nội bộ.
    dangerouslyAllowLocalIP: mediaIsLocal,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: mediaBase.protocol === 'http:' ? 'http' : 'https',
        hostname: mediaBase.hostname,
        port: mediaBase.port,
        pathname: `${mediaBase.pathname.replace(/\/$/, '')}/store/**`,
        search: '',
      },
    ],
  },
};

export default nextConfig;
