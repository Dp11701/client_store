'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuthStore } from '@/store/auth';

/** Pages that show the visitor's own data and so need the session straight away. */
const NEEDS_SESSION_NOW = /^\/(gio-hang|thanh-toan|tai-khoan|theo-doi-don-hang)(\/|$)/;
/** On browsing pages the login starts no later than this after the page comes alive. */
const LATEST_START_MS = 5000;

/**
 * Khởi tạo device_id + guest login khi vào site.
 *
 * On browsing pages (home, categories, products, search) the login waits until the
 * page has loaded and the browser is idle, so its requests do not compete with the
 * first photos. It starts at once when the visitor is on, or moves to, a page that
 * needs the session. initGuestSession() ignores repeat calls while one is running.
 */
export default function GuestAuthHydrator() {
  const pathname = usePathname();
  const needsNow = NEEDS_SESSION_NOW.test(pathname ?? '');

  useEffect(() => {
    void useAuthStore.persist.rehydrate();
  }, []);

  useEffect(() => {
    const start = () => {
      const s = useAuthStore.getState();
      if (!s.sessionReady) void s.initGuestSession();
    };
    if (needsNow) {
      start();
      return;
    }

    let idleId: number | undefined;
    const schedule = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(start, { timeout: 2000 });
      } else {
        // Safari has no requestIdleCallback.
        start();
      }
    };
    if (document.readyState === 'complete') schedule();
    else window.addEventListener('load', schedule, { once: true });
    // A slow connection can hold `load` back for a long time: do not wait for it forever.
    const fallback = setTimeout(start, LATEST_START_MS);

    return () => {
      window.removeEventListener('load', schedule);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      clearTimeout(fallback);
    };
  }, [needsNow]);

  return null;
}
