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
    // Seven widths instead of the default fifteen: every width is one more resize job
    // for a one-core server and one more file per photo. Phones land on 384/640/828.
    // Changing this list changes every image URL, so warm the cache after a deploy
    // (scripts/warm-cache.mjs).
    deviceSizes: [640, 828, 1200, 1920],
    imageSizes: [96, 256, 384],
    // The resized copies live in a Docker volume that survives deploys
    // (docker-compose.yml: web_image_cache). Cap it, oldest files go first.
    maximumDiskCacheSize: 400_000_000,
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
