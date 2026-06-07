'use client';

import { useEffect, useState } from 'react';
import { useCartStore } from '@/store/cart';

/** true sau khi giỏ đã khôi phục từ localStorage — tránh flash "giỏ trống". */
export function useCartHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const persist = useCartStore.persist;
    if (!persist) {
      setHydrated(true);
      return;
    }

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      setHydrated(true);
    };

    if (persist.hasHydrated()) {
      finish();
      return;
    }

    const unsub = persist.onFinishHydration(finish);
    const maybePromise = persist.rehydrate();
    if (maybePromise && typeof (maybePromise as Promise<void>).then === 'function') {
      (maybePromise as Promise<void>).then(finish).catch(finish);
    }

    const timeout = window.setTimeout(finish, 400);

    return () => {
      unsub();
      window.clearTimeout(timeout);
    };
  }, []);

  return hydrated;
}
