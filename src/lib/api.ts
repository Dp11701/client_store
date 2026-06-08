import type { Category, Product, Voucher } from '@/types';
import {
  buildProductListSearchParams,
  type CategoryFacets,
  type ProductListQuery,
} from '@/lib/product-list';

export type { CategoryFacets, ProductListQuery };

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:8888/api';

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

export async function fetchProducts(query?: ProductListQuery): Promise<Product[]> {
  const params = query ? buildProductListSearchParams(query) : new URLSearchParams();
  const qs = params.toString();
  const data = await apiFetch<Product[]>(`/products${qs ? `?${qs}` : ''}`);
  return data ?? [];
}

export async function fetchCategoryFacets(categorySlug: string): Promise<CategoryFacets | null> {
  const data = await apiFetch<CategoryFacets>(
    `/products/facets?category=${encodeURIComponent(categorySlug)}`
  );
  return data ?? null;
}

export async function fetchProductBySlug(slug: string): Promise<Product | null> {
  return apiFetch<Product>(`/products/slug/${encodeURIComponent(slug)}`);
}

export async function fetchCategories(): Promise<Category[]> {
  const data = await apiFetch<Category[]>('/categories');
  return data ?? [];
}

export async function fetchCategoriesForNav(): Promise<Category[]> {
  try {
    const res = await fetch(`${API_BASE}/categories`, {
      next: { revalidate: 300 },
    });
    if (!res.ok) return [];
    return (await res.json()) as Category[];
  } catch {
    return [];
  }
}

export async function fetchCategoryBySlug(slug: string): Promise<Category | null> {
  const categories = await fetchCategories();
  return categories.find((c) => c.slug === slug) ?? null;
}

export async function fetchVouchers(): Promise<Voucher[]> {
  const data = await apiFetch<Voucher[]>('/vouchers');
  return data ?? [];
}

export async function fetchVoucherByCode(code: string): Promise<Voucher | null> {
  const normalized = code.trim().toUpperCase();
  if (!normalized) return null;
  return apiFetch<Voucher>(`/vouchers/${encodeURIComponent(normalized)}`);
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

export async function createOrder(
  payload: CreateOrderPayload,
): Promise<{ orderCode: number; transferContent: string } | null> {
  return apiFetch('/orders', { method: 'POST', body: JSON.stringify(payload) });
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
