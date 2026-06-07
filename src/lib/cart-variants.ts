import type { Product, ProductSize } from '@/types';

export function isSizeAvailable(size: ProductSize): boolean {
  const v = size.available as boolean | string | undefined;
  if (v === false || v === 'false') return false;
  return Boolean(v ?? true);
}

export function getDefaultSize(product: Product): string {
  if (!product.sizes?.length) return 'Free size';
  return product.sizes.find((s) => isSizeAvailable(s))?.size ?? '';
}

function normalizeSizeLabel(size: string): string {
  return size.trim();
}

export function resolveCartVariant(
  product: Product,
  color: string,
  size: string
): { color: string; size: string; ok: boolean; error?: string } {
  const colors = product.colors ?? [];
  const sizes = product.sizes ?? [];
  const resolvedColor =
    normalizeSizeLabel(color) || colors[0]?.name || 'Mặc định';

  let resolvedSize = normalizeSizeLabel(size);

  if (sizes.length > 0) {
    const validLabels = sizes.map((s) => s.size);
    const needsFallback =
      !resolvedSize ||
      resolvedSize === 'Free size' ||
      !validLabels.includes(resolvedSize);

    if (needsFallback) {
      resolvedSize = getDefaultSize(product);
    }

    if (!resolvedSize) {
      return { color: resolvedColor, size: '', ok: false, error: 'missing_size' };
    }

    const sizeRow = sizes.find((s) => s.size === resolvedSize);
    if (!sizeRow || !isSizeAvailable(sizeRow)) {
      return {
        color: resolvedColor,
        size: resolvedSize,
        ok: false,
        error: 'size_unavailable',
      };
    }
  } else if (!resolvedSize) {
    resolvedSize = 'Free size';
  }

  return { color: resolvedColor, size: resolvedSize, ok: true };
}

export function isProductInStock(product: Product): boolean {
  const v = product.inStock as boolean | string | undefined;
  if (v === false || v === 'false') return false;
  return true;
}

export function canAddProductToCart(product: Product, color: string, size: string): boolean {
  if (!isProductInStock(product)) return false;
  return resolveCartVariant(product, color, size).ok;
}
