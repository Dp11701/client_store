export const PENDING_ORDER_KEY = 'tn_pending_order_v1';

export interface PendingOrderCache {
  cartKey: string;
  orderCode: number;
  createdAt: number;
}

export function getPendingOrderCache(): PendingOrderCache | null {
  try {
    const raw = sessionStorage.getItem(PENDING_ORDER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PendingOrderCache;
    if (
      typeof parsed.cartKey !== 'string' ||
      typeof parsed.orderCode !== 'number' ||
      typeof parsed.createdAt !== 'number'
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setPendingOrderCache(cache: PendingOrderCache) {
  try {
    sessionStorage.setItem(PENDING_ORDER_KEY, JSON.stringify(cache));
  } catch {
    /* ignore */
  }
}

export function clearPendingOrderCache() {
  try {
    sessionStorage.removeItem(PENDING_ORDER_KEY);
  } catch {
    /* ignore */
  }
}

export function isPendingOrderFresh(cache: PendingOrderCache, maxAgeMs = 30 * 60 * 1000) {
  return Date.now() - cache.createdAt < maxAgeMs;
}
