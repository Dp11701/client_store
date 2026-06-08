'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/auth';
import { useCartStore } from '@/store/cart';
import { useCartHydrated } from '@/hooks/useCartHydrated';

/** Đồng bộ mã voucher đã lưu sau khi có guest session + giỏ hydrate. */
export default function VoucherSync() {
  const sessionReady = useAuthStore((s) => s.sessionReady);
  const cartHydrated = useCartHydrated();
  const appliedVoucher = useCartStore((s) => s.appliedVoucher);
  const items = useCartStore((s) => s.items);

  useEffect(() => {
    if (!sessionReady || !cartHydrated || !appliedVoucher) return;
    void useCartStore.getState().syncVoucher();
  }, [sessionReady, cartHydrated, appliedVoucher, items]);

  return null;
}
