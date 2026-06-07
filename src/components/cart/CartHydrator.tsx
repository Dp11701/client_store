'use client';

import { useEffect } from 'react';
import { useCartStore } from '@/store/cart';

/** Khôi phục giỏ từ localStorage sớm trên client (persist không chạy khi SSR). */
export default function CartHydrator() {
  useEffect(() => {
    const persist = useCartStore.persist;
    if (!persist || persist.hasHydrated()) return;
    void persist.rehydrate();
  }, []);

  return null;
}
