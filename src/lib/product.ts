import type { Product, ProductSize } from '@/types';

function toBool(value: unknown, defaultValue = true): boolean {
  if (value === false || value === 'false') return false;
  if (value === true || value === 'true') return true;
  return defaultValue;
}

function normalizeSizes(sizes: ProductSize[] | undefined): ProductSize[] {
  return (sizes ?? []).map((s) => ({
    size: String(s.size ?? '').trim(),
    available: toBool(s.available, true),
  }));
}

/** Ảnh chính (`image`) luôn đứng đầu, sau đó `images[]` — bỏ trùng URL */
export function buildProductImageList(product: Pick<Product, 'image' | 'images'>): string[] {
  const seen = new Set<string>();
  const list: string[] = [];

  const add = (url: string | undefined) => {
    const resolved = resolveProductImageUrl(url ?? '');
    if (!resolved || seen.has(resolved)) return;
    seen.add(resolved);
    list.push(resolved);
  };

  add(product.image);
  for (const url of product.images ?? []) {
    add(url);
  }

  return list;
}

/** Chuẩn hóa product từ API trước khi đưa vào UI / giỏ hàng. */
export function normalizeProduct(product: Product): Product {
  const all = buildProductImageList(product);

  return {
    ...product,
    colors: product.colors ?? [],
    sizes: normalizeSizes(product.sizes),
    image: all[0] ?? resolveProductImageUrl(product.image ?? ''),
    images: all.length > 1 ? all.slice(1) : [],
    inStock: toBool(product.inStock, true),
    isSale: toBool(product.isSale, false),
    isNew: toBool(product.isNew, false),
  };
}

const DEFAULT_CDN =
  process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, '') ??
  'http://localhost:8888/media';

/** Chuẩn hóa URL ảnh của kho cũ (S3/CloudFront) hoặc key thô → kho ảnh hiện tại cho next/image */
export function resolveProductImageUrl(url: string): string {
  const trimmed = url?.trim() ?? '';
  if (!trimmed) return '';
  if (!trimmed.startsWith('http')) {
    return `${DEFAULT_CDN}/${trimmed.replace(/^\//, '')}`;
  }
  try {
    const key = new URL(trimmed).pathname.replace(/^\//, '');
    if (key.startsWith('store/')) {
      return `${DEFAULT_CDN}/${key}`;
    }
  } catch {
    /* giữ URL ngoài store */
  }
  return trimmed;
}

/** Gallery PDP / carousel — `image` trước, rồi `images` */
export function getProductImages(product: Product): string[] {
  return buildProductImageList(product);
}
