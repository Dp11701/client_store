import type { CartItem, Voucher } from '@/types';

export const DEFAULT_SHIP_FEE = 30_000;

export interface CartOrderSummary {
  subtotal: number;
  originalSubtotal: number;
  productSavings: number;
  voucherDiscount: number;
  shipping: number;
  total: number;
  totalSavings: number;
  itemCount: number;
}

export function makeCartLineId(productId: string, color: string, size: string) {
  return `${productId}::${color}::${size}`;
}

export function calculateVoucherDiscount(voucher: Voucher, subtotal: number, itemCount: number): number {
  if (voucher.minPurchase && subtotal < voucher.minPurchase) return 0;
  if (voucher.minItems && itemCount < voucher.minItems) return 0;
  if (voucher.discountType === 'percentage') {
    return Math.round((subtotal * voucher.discount) / 100);
  }
  return voucher.discount;
}

export function buildOrderSummary(
  items: CartItem[],
  voucher: Voucher | null | undefined
): CartOrderSummary {
  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const originalSubtotal = items.reduce(
    (sum, item) =>
      sum + (item.product.originalPrice ?? item.product.price) * item.quantity,
    0
  );
  const productSavings = Math.max(0, originalSubtotal - subtotal);

  const activeVoucher = voucher?.isActive ? voucher : null;
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
  const voucherDiscount = activeVoucher
    ? calculateVoucherDiscount(activeVoucher, subtotal, itemCount)
    : 0;

  const shipping = DEFAULT_SHIP_FEE;
  const total = Math.max(0, subtotal - voucherDiscount + shipping);
  const totalSavings = productSavings + voucherDiscount;

  return {
    subtotal,
    originalSubtotal,
    productSavings,
    voucherDiscount,
    shipping,
    total,
    totalSavings,
    itemCount,
  };
}
