'use client';

import { useEffect } from 'react';
import { clearPendingOrderCache } from '@/lib/pending-order';

/** Xóa cache đơn chờ sau khi thanh toán thành công — tránh mua lại bị nhảy thẳng success. */
export default function ClearPendingOrderOnSuccess() {
  useEffect(() => {
    clearPendingOrderCache();
  }, []);
  return null;
}
