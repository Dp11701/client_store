import { useAuthStore } from '@/store/auth';

/** Đợi guest login xong để gửi token khi validate voucher once-per-user. */
export async function waitGuestSession(timeoutMs = 10_000): Promise<boolean> {
  const store = useAuthStore.getState();
  if (store.sessionReady && store.token) return true;

  await store.initGuestSession();

  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const s = useAuthStore.getState();
    if (s.sessionReady && s.token) return true;
    if (s.sessionReady && !s.token) return false;
    await new Promise((r) => setTimeout(r, 80));
  }

  return Boolean(useAuthStore.getState().token);
}
