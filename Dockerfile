# syntax=docker/dockerfile:1

# Storefront Next.js (output: standalone). Build ở máy dev/CI, KHÔNG build trên VPS 1 GB RAM.
#   docker build --platform linux/amd64 -t <user>/thien-nga-web .

FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@10.11.0 --activate

# ── Cài dependencies (layer này được cache khi lockfile không đổi) ────────────
FROM base AS deps
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile

# ── Build ─────────────────────────────────────────────────────────────────────
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# NEXT_PUBLIC_* bị nhúng cứng vào bundle lúc build: đổi giá trị thì phải build lại image.
# `/api` = cùng origin, đi qua rewrite của Next tới API_PROXY_TARGET.
ARG NEXT_PUBLIC_API_URL=/api
# Bắt buộc truyền khi build: URL kho ảnh trên máy chủ, vd. https://www.ten-mien.vn/media
ARG NEXT_PUBLIC_MEDIA_BASE_URL
ARG NEXT_PUBLIC_BANK_CODE
ARG NEXT_PUBLIC_BANK_ACCOUNT_NO
ARG NEXT_PUBLIC_BANK_ACCOUNT_NAME
# Đích của rewrite /api/* cũng được chốt lúc build (tên service trong docker-compose).
ARG API_PROXY_TARGET=http://api:8888

ENV NEXT_TELEMETRY_DISABLED=1
# Trang chủ, danh mục và sản phẩm được dựng sẵn lúc build, nên build cần đọc được danh mục
# thật: truyền BUILD_API_URL (vd. https://www.ten-mien.vn/api, chỉ đọc). Giá trị này chỉ
# sống trong tầng build; image chạy thật vẫn gọi http://api:8888/api (xem tầng runner).
# Không truyền, hoặc API không với tới: các trang danh sách được dựng rỗng và deploy.sh
# làm mới chúng ngay sau khi container chạy.
ARG BUILD_API_URL=http://api:8888/api
ENV API_INTERNAL_URL=$BUILD_API_URL
RUN pnpm build

# ── Image chạy thật: chỉ có server.js + file đã trace, không có node_modules đầy đủ ──
FROM node:22-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
# Mặc định Docker đặt HOSTNAME = id container, server.js sẽ chỉ nghe trên đó.
ENV HOSTNAME=0.0.0.0
# SSR gọi API qua mạng nội bộ; docker-compose có thể ghi đè.
ENV API_INTERNAL_URL=http://api:8888/api

COPY --from=builder --chown=node:node /app/.next/standalone ./
COPY --from=builder --chown=node:node /app/.next/static ./.next/static
COPY --from=builder --chown=node:node /app/public ./public
# Chạy sau mỗi lần deploy để tạo sẵn ảnh đã thu nhỏ (deploy.sh gọi).
COPY --from=builder --chown=node:node /app/scripts/warm-cache.mjs ./scripts/warm-cache.mjs

# Ảnh đã thu nhỏ được giữ trong một volume gắn vào .next/cache/images. Thư mục phải có
# sẵn và thuộc về `node` TRƯỚC khi volume được tạo lần đầu: Docker chép quyền sở hữu từ
# image sang volume mới, thiếu bước này volume thuộc root và mọi lần ghi đều hỏng âm thầm.
RUN mkdir -p .next/cache/images && chown -R node:node .next/cache

USER node
EXPOSE 3000

# favicon là file tĩnh: kiểm tra server sống mà không kéo theo lời gọi API nào.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -q --spider http://127.0.0.1:3000/favicon.ico || exit 1

CMD ["node", "server.js"]
