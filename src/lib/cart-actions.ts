import type { Product } from '@/types';
import { getDefaultSize, resolveCartVariant } from '@/lib/cart-variants';

export type PreparedCartLine =
  | { ok: true; color: string; size: string }
  | { ok: false; error: string };

/** Chuẩn bị màu/size trước khi gọi cart.addItem — tự fallback size hợp lệ. */
export function prepareAddToCart(
  product: Product,
  color: string,
  size: string
): PreparedCartLine {
  const first = resolveCartVariant(product, color, size);
  if (first.ok) {
    return { ok: true, color: first.color, size: first.size };
  }

  const fallbackSize = getDefaultSize(product);
  const fallbackColor = color || product.colors?.[0]?.name || '';
  if (fallbackSize && (fallbackSize !== size || fallbackColor !== color)) {
    const second = resolveCartVariant(product, fallbackColor, fallbackSize);
    if (second.ok) {
      return { ok: true, color: second.color, size: second.size };
    }
  }

  return { ok: false, error: first.error ?? 'invalid_variant' };
}
