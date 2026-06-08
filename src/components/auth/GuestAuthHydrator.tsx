'use client';

import { useEffect } from 'react';
import { useAuthStore } from '@/store/auth';

/** Khởi tạo device_id + guest login khi vào site. */
export default function GuestAuthHydrator() {
  useEffect(() => {
    void useAuthStore.persist.rehydrate();
    void useAuthStore.getState().initGuestSession();
  }, []);

  return null;
}
