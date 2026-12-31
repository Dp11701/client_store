import type { Category, FlashSaleMeta, Product, SizeChart, Voucher } from '@/types';
import { authHeaders } from '@/lib/auth-token';
import {
  buildProductListSearchParams,
  type CategoryFacets,
  type ProductListQuery,
} from '@/lib/product-list';

export type { CategoryFacets, ProductListQuery };

const PUBLIC_API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:8888/api';

// Phía server (SSR) gọi thẳng API qua mạng nội bộ khi có API_INTERNAL_URL
// (vd. http://api:8888/api trong docker-compose). Trình duyệt luôn dùng URL công khai,
// có thể là đường dẫn tương đối `/api` đi qua rewrite của Next.
function serverApiBase(): string {
  const internal = process.env.API_INTERNAL_URL?.replace(/\/$/, '');
  if (internal) return internal;
  // fetch phía server bắt buộc URL tuyệt đối: với URL tương đối, `next build` treo ở
  // bước sinh trang tĩnh cho tới khi quá 60 giây.
  return PUBLIC_API_BASE.startsWith('/')
    ? `http://127.0.0.1:8888${PUBLIC_API_BASE}`
    : PUBLIC_API_BASE;
}

const IS_SERVER = typeof window === 'undefined';
const API_BASE = IS_SERVER ? serverApiBase() : PUBLIC_API_BASE;

/** How long a catalog page may be served from cache before it is rebuilt in the background. */
export const CATALOG_REVALIDATE_SECONDS = 60;

// `next build` inside Docker may not reach the API. The list pages are allowed to be
// built empty then (deploy.sh refreshes them right after start) instead of failing
// the build. Single-item lookups stay strict: a real product must never be baked as 404.
const IS_BUILD = process.env.NEXT_PHASE === 'phase-production-build';

/**
 * Public catalog read (products, categories, vouchers, size charts).
 *
 * On the server the answer is cached for a minute, which lets the catalog pages be
 * served as static HTML. Only a 404 means "not there": a network error or a 5xx
 * throws, so a failed rebuild keeps the last good page instead of caching an empty
 * one. In the browser it behaves like every other call: fresh, and null on failure.
 */
async function catalogFetch<T>(path: string, lenientAtBuild = false): Promise<T | null> {
  if (!IS_SERVER) return apiFetch<T>(path);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      next: { revalidate: CATALOG_REVALIDATE_SECONDS },
    });
    if (res.status === 404) return null;
    if (!res.ok) throw new Error(`API ${res.status} for ${path}`);
    return (await res.json()) as T;
  } catch (err) {
    if (IS_BUILD && lenientAtBuild) return null;
    throw err;
  }
}

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export async function fetchProducts(
  query?: ProductListQuery,
  opts?: { lenientAtBuild?: boolean }
): Promise<Product[]> {
  const params = query ? buildProductListSearchParams(query) : new URLSearchParams();
  const qs = params.toString();
  const data = await catalogFetch<Product[]>(
    `/products${qs ? `?${qs}` : ''}`,
    opts?.lenientAtBuild
  );
  return data ?? [];
}

export async function fetchCategoryFacets(categorySlug: string): Promise<CategoryFacets | null> {
  const data = await catalogFetch<CategoryFacets>(
    `/products/facets?category=${encodeURIComponent(categorySlug)}`
  );
  return data ?? null;
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  return catalogFetch<Product>(`/products/slug/${encodeURIComponent(slug)}`);
}

export async function fetchFlashSaleMeta(): Promise<FlashSaleMeta> {
  const data = await catalogFetch<FlashSaleMeta>('/products/flash-sale');
  return data ?? { active: false, endsAt: null, productCount: 0 };
}

export async function fetchCategories(opts?: { lenientAtBuild?: boolean }): Promise<Category[]> {
  const data = await catalogFetch<Category[]>('/categories', opts?.lenientAtBuild);
  return data ?? [];
}

/** Header menu. Shares the cached `/categories` answer with the pages; never fails the layout. */
export async function fetchCategoriesForNav(): Promise<Category[]> {
  try {
    return (await catalogFetch<Category[]>('/categories', true)) ?? [];
  } catch {
    return [];
  }
}

export async function fetchCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await fetchCategories();
  return categories.find((c) => c.slug === slug) ?? null;
}

export async function fetchVouchers(): Promise<Voucher[]> {
  const data = await catalogFetch<Voucher[]>('/vouchers');
  return data ?? [];
}

export async function fetchSizeCharts(): Promise<SizeChart[]> {
  const data = await catalogFetch<SizeChart[]>('/size-charts');
  return data ?? [];
}

export async function fetchSizeChartForProduct(product: Pick<Product, 'sizeChartId' | 'categorySlug'>): Promise<SizeChart | null> {
  const params = new URLSearchParams();
  if (product.sizeChartId) params.set('sizeChartId', product.sizeChartId);
  if (product.categorySlug) params.set('categorySlug', product.categorySlug);
  const qs = params.toString();
  return catalogFetch<SizeChart>(`/size-charts/resolve${qs ? `?${qs}` : ''}`);
}

export async function fetchVoucherByCode(code: string): Promise<Voucher | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  return apiFetch<Voucher>(`/vouchers/${encodeURIComponent(normalized)}`);
}

export async function validateVoucher(
  code: string,
  subtotal: number,
  itemCount: number,
): Promise<{ ok: true; voucher: Voucher } | { ok: false; error: string }> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) {
    return { ok: false, error: 'Vui lòng nhập mã giảm giá' };
  }
  try {
    const res = await fetch(`${API_BASE}/vouchers/validate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify({ code: normalized, subtotal, itemCount }),
      cache: 'no-store',
    });
    if (!res.ok) {
      let error = 'Mã giảm giá không hợp lệ hoặc đã hết hạn';
      try {
        const body = (await res.json()) as { message?: string | string[] };
        if (typeof body.message === 'string') error = body.message;
        else if (Array.isArray(body.message) && body.message[0]) error = body.message[0];
      } catch {
        /* ignore */
      }
      return { ok: false, error };
    }
    const voucher = (await res.json()) as Voucher;
    return { ok: true, voucher };
  } catch {
    return { ok: false, error: 'Không thể kiểm tra mã giảm giá' };
  }
}

export async function seedDatabase(force = false): Promise<unknown> {
  return apiFetch(`/seed?force=${force}`, { method: 'POST' });
}

export function getApiBaseUrl() {
  return API_BASE;
}

// ── Orders ────────────────────────────────────────────────────────────────────

export interface CreateOrderPayload {
  customer: { name: string; phone: string; email: string };
  shippingAddress: { province: string; district: string; ward: string; address: string };
  items: Array<{
    productId: string; title: string; price: number;
    quantity: number; color: string; size: string; image: string;
  }>;
  shippingMethod: string;
  shippingCost: number;
  paymentMethod: 'vietqr' | 'cod';
  subtotal: number;
  taxAmount: number;
  total: number;
  note?: string;
  voucherCode?: string;
}

export interface OrderStatusResponse {
  orderCode: number;
  paymentStatus: string;
  orderStatus: string;
  total: number;
  transferContent: string;
  paymentMethod: string;
  customer: { name: string; phone: string; email: string };
}

export type CreateOrderResult =
  | { ok: true; orderCode: number; transferContent: string }
  | { ok: false; error: string };

export async function createOrder(payload: CreateOrderPayload): Promise<CreateOrderResult> {
  try {
    const res = await fetch(`${API_BASE}/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...authHeaders() },
      body: JSON.stringify(payload),
      cache: 'no-store',
    });
    if (!res.ok) {
      let error = 'Không thể tạo đơn hàng. Vui lòng thử lại.';
      try {
        const body = (await res.json()) as { message?: string | string[] };
        if (typeof body.message === 'string') error = body.message;
        else if (Array.isArray(body.message) && body.message[0]) error = body.message[0];
      } catch {
        /* ignore */
      }
      return { ok: false, error };
    }
    const data = (await res.json()) as { orderCode: number; transferContent: string };
    return { ok: true, ...data };
  } catch {
    return { ok: false, error: 'Không thể tạo đơn hàng. Vui lòng thử lại.' };
  }
}

// ── Guest auth ────────────────────────────────────────────────────────────────

export interface GuestProfile {
  id: string;
  deviceId: string;
  type: 'guest' | 'registered';
  name: string;
  email: string;
  phone: string;
  profileCompleted: boolean;
  shippingAddress: {
    province: string;
    district: string;
    ward: string;
    address: string;
  } | null;
  tier: string;
  points: number;
  memberSince: string;
}

export interface GuestLoginResponse {
  token: string;
  user: GuestProfile;
}

export async function createDeviceId(): Promise<{ deviceId: string } | null> {
  return apiFetch('/auth/devices', { method: 'POST' });
}

export async function guestLogin(deviceId: string): Promise<GuestLoginResponse | null> {
  return apiFetch('/auth/guest/login', {
    method: 'POST',
    body: JSON.stringify({ deviceId }),
  });
}

export async function fetchAuthMe(): Promise<GuestProfile | null> {
  return apiFetch('/auth/me', { headers: authHeaders() });
}

export async function updateAuthProfile(patch: {
  name?: string;
  email?: string;
  phone?: string;
  shippingAddress?: GuestProfile['shippingAddress'];
}): Promise<GuestProfile | null> {
  return apiFetch('/auth/me', {
    method: 'PATCH',
    headers: authHeaders(),
    body: JSON.stringify(patch),
  });
}

export interface MyOrderSummary {
  orderCode: number;
  paymentStatus: string;
  orderStatus: string;
  total: number;
  subtotal?: number;
  shippingCost?: number;
  shippingMethod?: string;
  voucherCode?: string;
  voucherDiscount?: number;
  taxAmount?: number;
  paymentMethod: string;
  customer: { name: string; phone: string; email: string };
  shippingAddress?: { province: string; district: string; ward: string; address: string };
  items: Array<{
    title: string;
    quantity: number;
    price: number;
    image: string;
    color?: string;
    size?: string;
  }>;
  transferContent: string;
  note?: string;
  createdAt: string;
}

export async function fetchMyOrders(): Promise<MyOrderSummary[]> {
  const data = await apiFetch<MyOrderSummary[]>('/orders/me/list', { headers: authHeaders() });
  return data ?? [];
}

export async function fetchMyOrder(orderCode: number): Promise<MyOrderSummary | null> {
  return apiFetch(`/orders/me/${orderCode}`, { headers: authHeaders() });
}

export async function getOrderStatus(orderCode: number): Promise<OrderStatusResponse | null> {
  return apiFetch(`/orders/${orderCode}/status`);
}

// ── Newsletter ────────────────────────────────────────────────────────────────

export type SubscribeNewsletterResult =
  | { ok: true; emailSent: boolean; mailConfigured?: boolean; mailMessage?: string }
  | { ok: false; message: string };

export async function subscribeNewsletter(email: string): Promise<SubscribeNewsletterResult> {
  try {
    const res = await fetch(`${API_BASE}/newsletter/subscribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: email.trim() }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      ok?: boolean;
      emailSent?: boolean;
      mailConfigured?: boolean;
      mailMessage?: string;
      message?: string | string[];
    };

    if (!res.ok) {
      const msg = Array.isArray(data.message) ? data.message[0] : data.message;
      return { ok: false, message: msg ?? 'Không thể đăng ký. Vui lòng thử lại.' };
    }

    return {
      ok: true,
      emailSent: data.emailSent ?? false,
      mailConfigured: data.mailConfigured,
      mailMessage: data.mailMessage,
    };
  } catch {
    return { ok: false, message: 'Không kết nối được máy chủ. Vui lòng thử lại sau.' };
  }
}
