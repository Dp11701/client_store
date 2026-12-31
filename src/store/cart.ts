import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { CartItem, Product } from '@/types';
import {
  buildOrderSummary,
  makeCartLineId,
  type CartOrderSummary,
} from '@/lib/cart-utils';
import { validateVoucher } from '@/lib/api';
import { waitGuestSession } from '@/lib/wait-guest-session';
import type { Voucher } from '@/types';
import { isProductInStock, resolveCartVariant } from '@/lib/cart-variants';
const MAX_QTY = 99;

export interface CartToast {
  message: string;
  variant: 'success' | 'error';
  href?: string;
  hrefLabel?: string;
}

interface AddItemResult {
  ok: boolean;
  error?: string;
  merged?: boolean;
}

interface ApplyVoucherResult {
  ok: boolean;
  error?: string;
}

interface CartStore {
  items: CartItem[];
  giftWrap: boolean;
  appliedVoucher: string | null;
  appliedVoucherData: Voucher | null;
  toast: CartToast | null;

  addItem: (
    product: Product,
    color: string,
    size: string,
    quantity: number,
    options?: { mode?: 'add' | 'set' }
  ) => AddItemResult;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  setGiftWrap: (enabled: boolean) => void;
  applyVoucher: (code: string) => Promise<ApplyVoucherResult>;
  /** Kiểm tra lại mã đã lưu (hết hạn, đã dùng, đơn tối thiểu). */
  syncVoucher: () => Promise<ApplyVoucherResult>;
  hydrateVoucher: () => Promise<void>;
  clearVoucher: () => void;
  clearCart: () => void;
  dismissToast: () => void;

  getTotalPrice: () => number;
  getTotalItems: () => number;
  getOrderSummary: () => CartOrderSummary;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      giftWrap: false,
      appliedVoucher: null,
      appliedVoucherData: null,
      toast: null,

      addItem: (product, color, size, quantity, options) => {
        const mode = options?.mode ?? 'add';
        const variant = resolveCartVariant(product, color, size);
        if (!variant.ok) {
          const msg =
            variant.error === 'size_unavailable'
              ? 'Size đã chọn hiện hết hàng'
              : 'Vui lòng chọn size trước khi thêm vào giỏ';
          set({ toast: { message: msg, variant: 'error' } });
          return { ok: false, error: variant.error };
        }
        if (!isProductInStock(product)) {
          set({ toast: { message: 'Sản phẩm hiện không còn hàng', variant: 'error' } });
          return { ok: false, error: 'out_of_stock' };
        }

        const { color: resolvedColor, size: resolvedSize } = variant;
        const qty = Math.min(MAX_QTY, Math.max(1, Math.floor(quantity)));
        const lineId = makeCartLineId(product.id, resolvedColor, resolvedSize);

        let merged = false;
        const actionLabel = { current: 'Đã thêm vào giỏ hàng' };

        set((state) => {
          const existing = state.items.find((item) => item.id === lineId);
          if (existing) {
            merged = mode === 'add';
            actionLabel.current =
              mode === 'set' ? 'Đã chọn sản phẩm' : 'Đã cập nhật số lượng trong giỏ';
            const nextQty =
              mode === 'set'
                ? qty
                : Math.min(MAX_QTY, existing.quantity + qty);
            const toast =
              mode === 'set'
                ? null
                : {
                    message: `${actionLabel.current}: ${product.title}`,
                    variant: 'success' as const,
                    href: '/gio-hang',
                    hrefLabel: 'Xem giỏ hàng',
                  };
            return {
              items: state.items.map((item) =>
                item.id === lineId ? { ...item, quantity: nextQty } : item
              ),
              toast,
            };
          }
          const toast =
            mode === 'set'
              ? null
              : {
                  message: `${actionLabel.current}: ${product.title}`,
                  variant: 'success' as const,
                  href: '/gio-hang',
                  hrefLabel: 'Xem giỏ hàng',
                };
          return {
            items: [
              ...state.items,
              { id: lineId, product, quantity: qty, color: resolvedColor, size: resolvedSize },
            ],
            toast,
          };
        });

        return { ok: true, merged };
      },

      removeItem: (id) =>
        set((state) => ({
          items: state.items.filter((item) => item.id !== id),
        })),

      updateQuantity: (id, quantity) => {
        if (quantity < 1) {
          get().removeItem(id);
          return;
        }
        set((state) => ({
          items: state.items.map((item) =>
            item.id === id
              ? { ...item, quantity: Math.min(MAX_QTY, Math.floor(quantity)) }
              : item
          ),
        }));
      },

      setGiftWrap: (enabled) => set({ giftWrap: enabled }),

      syncVoucher: async () => {
        const { appliedVoucher, items } = get();
        if (!appliedVoucher) return { ok: true };

        const hasSession = await waitGuestSession();
        if (!hasSession) {
          return { ok: false, error: 'Chưa sẵn sàng phiên khách. Vui lòng thử lại.' };
        }

        const summary = buildOrderSummary(items, null);
        const result = await validateVoucher(appliedVoucher, summary.subtotal, summary.itemCount);
        if (result.ok) {
          set({ appliedVoucherData: result.voucher });
          return { ok: true };
        }

        set({ appliedVoucher: null, appliedVoucherData: null });
        return { ok: false, error: result.error };
      },

      applyVoucher: async (code) => {
        const trimmed = code.trim();
        if (!trimmed) {
          return { ok: false, error: 'empty' };
        }

        const hasSession = await waitGuestSession();
        if (!hasSession) {
          const msg = 'Đang khởi tạo phiên. Vui lòng thử lại sau giây lát.';
          set({ toast: { message: msg, variant: 'error' } });
          return { ok: false, error: msg };
        }

        const summary = buildOrderSummary(get().items, null);
        const result = await validateVoucher(trimmed, summary.subtotal, summary.itemCount);
        if (!result.ok) {
          set({ toast: { message: result.error, variant: 'error' } });
          return { ok: false, error: result.error };
        }

        const { voucher } = result;
        set({
          appliedVoucher: voucher.code,
          appliedVoucherData: voucher,
          toast: { message: `Đã áp dụng mã ${voucher.code}`, variant: 'success' },
        });
        return { ok: true };
      },

      hydrateVoucher: async () => {
        await get().syncVoucher();
      },

      clearVoucher: () => set({ appliedVoucher: null, appliedVoucherData: null }),

      clearCart: () =>
        set({ items: [], appliedVoucher: null, appliedVoucherData: null, giftWrap: false }),

      dismissToast: () => set({ toast: null }),

      getTotalPrice: () => buildOrderSummary(get().items, get().appliedVoucherData).subtotal,

      getTotalItems: () =>
        get().items.reduce((total, item) => total + item.quantity, 0),

      getOrderSummary: () =>
        buildOrderSummary(get().items, get().appliedVoucherData),
    }),
    {
      name: 'cart-storage',
      skipHydration: true,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        items: state.items,
        giftWrap: state.giftWrap,
        appliedVoucher: state.appliedVoucher,
        appliedVoucherData: state.appliedVoucherData,
      }),
      merge: (persisted, current) => {
        const p = persisted as Partial<CartStore>;
        const byId = new Map<string, CartItem>();
        for (const item of p.items ?? []) {
          if (item?.id && item?.product?.id) byId.set(item.id, item);
        }
        for (const item of current.items ?? []) {
          if (item?.id && item?.product?.id) byId.set(item.id, item);
        }
        return {
          ...current,
          giftWrap: current.giftWrap ?? p.giftWrap ?? false,
          items: Array.from(byId.values()),
          appliedVoucher: current.appliedVoucher ?? p.appliedVoucher ?? null,
          appliedVoucherData:
            current.appliedVoucherData ?? p.appliedVoucherData ?? null,
          toast: null,
        };
      },
      onRehydrateStorage: () => (state, err) => {
        if (err) {
          console.warn('[cart] rehydrate failed', err);
          return;
        }
        if (!state) return;
        state.items = (state.items ?? []).filter(
          (item) => item?.id && item?.product?.id
        );
      },
    }
  )
);
