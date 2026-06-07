import type { CartItem, Voucher } from '@/types';

export const FREE_SHIP_THRESHOLD = 1_500_000;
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
  freeShipping: boolean;
}

export function makeCartLineId(productId: string, color: string, size: string) {
  return `${productId}::${color}::${size}`;
}

export function calculateVoucherDiscount(voucher: Voucher, subtotal: number): number {
  if (voucher.minPurchase && subtotal < voucher.minPurchase) return 0;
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
  const voucherDiscount = activeVoucher ? calculateVoucherDiscount(activeVoucher, subtotal) : 0;

  const freeShipping = subtotal >= FREE_SHIP_THRESHOLD;
  const shipping = freeShipping ? 0 : DEFAULT_SHIP_FEE;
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
    itemCount: items.reduce((sum, item) => sum + item.quantity, 0),
    freeShipping,
  };
}
