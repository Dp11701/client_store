'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import EmptyState from '@/components/ui/EmptyState';
import { useCartStore } from '@/store/cart';
import { useAuthStore } from '@/store/auth';
import { useCartHydrated } from '@/hooks/useCartHydrated';
import { useWishlistStore } from '@/store/wishlist';
import { FREE_SHIP_THRESHOLD } from '@/lib/cart-utils';
import { formatVND } from '@/lib/utils';
import { cn } from '@/lib/utils';
import type { CartItem } from '@/types';
import { resolveProductImageUrl } from '@/lib/product';

function FreeShippingBar({
  total,
  freeShipping,
}: Readonly<{ total: number; freeShipping: boolean }>) {
  const pct = Math.min((total / FREE_SHIP_THRESHOLD) * 100, 100);
  const remain = FREE_SHIP_THRESHOLD - total;

  return (
    <div className="bg-[var(--tn-bg-elevated)] border border-[var(--tn-border)] p-4 md:p-5 mb-6 md:mb-8">
      <div className="flex items-center gap-2 mb-3">
        <span className="text-[18px]" aria-hidden>
          🚚
        </span>
        <p className="text-[13px] md:text-[14px] text-[var(--tn-fg-2)]">
          {freeShipping ? (
            <>
              Bạn được <strong className="text-[var(--tn-fg-1)] font-medium">miễn phí vận chuyển</strong>
            </>
          ) : (
            <>
              Mua thêm <strong className="text-[var(--tn-fg-1)]">{formatVND(remain)}</strong> để được
              miễn phí vận chuyển
            </>
          )}
        </p>
      </div>
      <div className="h-[3px] bg-[var(--tn-border)] rounded-pill overflow-hidden">
        <div
          className={cn(
            'h-full rounded-pill transition-all duration-normal',
            freeShipping ? 'bg-[var(--tn-success)] w-full' : 'bg-[var(--tn-accent)]'
          )}
          style={freeShipping ? undefined : { width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function StepIndicator({ current }: Readonly<{ current: 0 | 1 | 2 }>) {
  const steps = ['Giỏ hàng', 'Thông tin & vận chuyển', 'Thanh toán'] as const;
  return (
    <div className="flex items-center gap-0 mb-8 md:mb-10 overflow-x-auto pb-1">
      {steps.map((label, i) => {
        const active = i === current;
        const completed = i < current;
        return (
          <React.Fragment key={label}>
            <div className="flex flex-col items-center gap-1.5 flex-shrink-0 min-w-[72px]">
              <div
                className={cn(
                  'w-7 h-7 rounded-circle flex items-center justify-center text-[12px] font-medium',
                  active || completed
                    ? 'bg-[var(--tn-fg-1)] text-white'
                    : 'border border-[var(--tn-border-strong)] text-[var(--tn-fg-3)]'
                )}
              >
                {completed ? '✓' : i + 1}
              </div>
              <span
                className={cn(
                  'text-[10px] md:text-[11px] tracking-[0.04em] text-center max-w-[100px] leading-tight',
                  active ? 'text-[var(--tn-fg-1)] font-medium' : 'text-[var(--tn-fg-3)]'
                )}
              >
                {label}
              </span>
            </div>
            {i < steps.length - 1 && (
              <div
                className={cn(
                  'flex-1 min-w-[24px] h-px mx-2 mb-5',
                  i < current ? 'bg-[var(--tn-fg-1)]' : 'bg-[var(--tn-border-strong)]'
                )}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

function CartRow({ item }: Readonly<{ item: CartItem }>) {
  const { removeItem, updateQuantity } = useCartStore();
  const wishlist = useWishlistStore();
  const inWishlist = wishlist.hasItem(item.product.id);

  const lineTotal = item.product.price * item.quantity;
  const lineOriginal = (item.product.originalPrice ?? item.product.price) * item.quantity;

  function saveToWishlist() {
    if (!inWishlist) wishlist.addItem(item.product);
  }

  return (
    <tr className="border-b border-[var(--tn-border)] last:border-0 hover:bg-[var(--tn-bg-elevated)]/60 transition-colors">
      <td className="p-4 align-top">
        <div className="flex gap-4">
          <Link
            href={`/san-pham/${item.product.slug}`}
            className="relative w-[120px] h-[160px] flex-shrink-0 bg-[var(--tn-accent-soft)] overflow-hidden"
          >
            <Image
              src={resolveProductImageUrl(item.product.image)}
              alt={item.product.title}
              fill
              sizes="120px"
              className="object-cover hover:scale-[1.02] transition-transform duration-slow"
            />
          </Link>
          <div className="flex flex-col justify-center gap-1 min-w-0 py-1">
            <p className="text-eyebrow text-[var(--tn-fg-2)]">{item.product.collection}</p>
            <Link
              href={`/san-pham/${item.product.slug}`}
              className="font-display italic text-[18px] text-[var(--tn-fg-1)] hover:text-[var(--tn-primary)] transition-colors leading-snug"
            >
              {item.product.title}
            </Link>
            <p className="text-[13px] text-[var(--tn-fg-3)] mt-1">
              <span className="text-[var(--tn-fg-2)]">Màu:</span> {item.color}
            </p>
            <p className="text-[13px] text-[var(--tn-fg-3)]">
              <span className="text-[var(--tn-fg-2)]">Size:</span> {item.size}
            </p>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
              <button
                type="button"
                onClick={saveToWishlist}
                disabled={inWishlist}
                className="text-[12px] text-[var(--tn-fg-3)] hover:text-[var(--tn-primary)] transition-colors underline underline-offset-2 disabled:opacity-50"
              >
                {inWishlist ? 'Đã lưu yêu thích' : 'Lưu vào yêu thích'}
              </button>
              <Link
                href={`/san-pham/${item.product.slug}`}
                className="text-[12px] text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)] transition-colors underline underline-offset-2"
              >
                Sửa
              </Link>
            </div>
          </div>
        </div>
      </td>

      <td className="p-4 text-center align-middle">
        <div className="inline-flex items-center border border-[var(--tn-border-strong)] h-10">
          <button
            type="button"
            onClick={() => updateQuantity(item.id, item.quantity - 1)}
            className="w-9 h-full flex items-center justify-center hover:bg-[var(--tn-bg-elevated)] text-[18px]"
            aria-label="Giảm số lượng"
          >
            −
          </button>
          <span className="w-9 text-center text-[14px] font-medium">{item.quantity}</span>
          <button
            type="button"
            onClick={() => updateQuantity(item.id, item.quantity + 1)}
            className="w-9 h-full flex items-center justify-center hover:bg-[var(--tn-bg-elevated)] text-[18px]"
            aria-label="Tăng số lượng"
          >
            +
          </button>
        </div>
      </td>

      <td className="p-4 text-right align-middle whitespace-nowrap">
        <span className="text-[14px] font-semibold text-[var(--tn-fg-1)]">
          {formatVND(lineTotal)}
        </span>
        {item.product.originalPrice && lineOriginal > lineTotal && (
          <p className="text-[12px] text-[var(--tn-fg-3)] line-through mt-0.5">
            {formatVND(lineOriginal)}
          </p>
        )}
      </td>

      <td className="p-4 align-middle">
        <button
          type="button"
          onClick={() => removeItem(item.id)}
          className="w-8 h-8 flex items-center justify-center hover:bg-[var(--tn-bg-elevated)] text-[var(--tn-fg-3)] hover:text-[var(--tn-danger)] transition-colors"
          aria-label={`Xóa ${item.product.title}`}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </td>
    </tr>
  );
}

/** Mobile cart row — design M04 */
function CartRowMobile({ item }: Readonly<{ item: CartItem }>) {
  const { removeItem, updateQuantity } = useCartStore();

  return (
    <div className="flex gap-3 py-4 border-b border-[var(--tn-border)] last:border-0">
      <Link
        href={`/san-pham/${item.product.slug}`}
        className="relative w-[88px] h-[118px] flex-shrink-0 bg-[var(--tn-accent-soft)] overflow-hidden"
      >
        <Image src={resolveProductImageUrl(item.product.image)} alt={item.product.title} fill sizes="88px" className="object-cover" />
      </Link>
      <div className="flex-1 min-w-0 flex flex-col">
        <Link
          href={`/san-pham/${item.product.slug}`}
          className="font-display italic text-[16px] text-[var(--tn-fg-1)] leading-snug line-clamp-2"
        >
          {item.product.title}
        </Link>
        <p className="text-[12px] text-[var(--tn-fg-3)] mt-1">
          {item.color} · Size {item.size}
        </p>
        <div className="flex items-center justify-between mt-auto pt-3">
          <div className="inline-flex items-center border border-[var(--tn-border-strong)] h-8">
            <button
              type="button"
              onClick={() => updateQuantity(item.id, item.quantity - 1)}
              className="w-8 h-full text-[16px]"
              aria-label="Giảm"
            >
              −
            </button>
            <span className="w-7 text-center text-[13px] font-medium">{item.quantity}</span>
            <button
              type="button"
              onClick={() => updateQuantity(item.id, item.quantity + 1)}
              className="w-8 h-full text-[16px]"
              aria-label="Tăng"
            >
              +
            </button>
          </div>
          <span className="text-[14px] font-semibold text-[var(--tn-fg-1)]">
            {formatVND(item.product.price * item.quantity)}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => removeItem(item.id)}
        className="self-start p-1 text-[var(--tn-fg-3)] hover:text-[var(--tn-danger)]"
        aria-label="Xóa"
      >
        ×
      </button>
    </div>
  );
}

export default function CartPage() {
  const router = useRouter();
  const cart = useCartStore();
  const sessionReady = useAuthStore((s) => s.sessionReady);
  const cartHydrated = useCartHydrated();
  const [voucherInput, setVoucherInput] = useState('');
  const [voucherApplying, setVoucherApplying] = useState(false);
  const [voucherError, setVoucherError] = useState<string | null>(null);

  const summary = cart.getOrderSummary();

  async function handleApplyVoucher() {
    const code = voucherInput.trim();
    if (!code || !sessionReady) return;
    setVoucherApplying(true);
    setVoucherError(null);
    const result = await cart.applyVoucher(code);
    setVoucherApplying(false);
    if (result.ok) {
      setVoucherInput('');
    } else if (result.error && result.error !== 'empty') {
      setVoucherError(result.error);
    }
  }

  if (!cartHydrated) {
    return (
      <div className="max-w-2xl mx-auto px-6 py-24 md:py-32 text-center">
        <p className="text-[15px] text-[var(--tn-fg-3)]">Đang tải giỏ hàng…</p>
      </div>
    );
  }

  if (cart.items.length === 0) {
    return (
      <EmptyState
        eyebrow="Bước 1 / 3"
        title="Giỏ hàng trống"
        description="Vẫn còn chỗ cho một chiếc đầm mới ♡"
        actionLabel="Khám phá danh mục"
        actionHref="/danh-muc"
      />
    );
  }

  return (
    <div className="bg-[var(--tn-bg-page)] pb-28 md:pb-0">
      <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-8 md:py-14">

        <div className="mb-6 md:mb-8">
          <p className="text-eyebrow text-[var(--tn-fg-2)] mb-2">Bước 1 / 3</p>
          <h1 className="font-display italic text-[36px] md:text-[40px] text-[var(--tn-fg-1)] leading-tight mb-1">
            Giỏ hàng của bạn
          </h1>
          <p className="text-[14px] text-[var(--tn-fg-3)]">
            {summary.itemCount} sản phẩm · Vẫn còn chỗ cho một chiếc đầm nữa ♡
          </p>
        </div>

        <StepIndicator current={0} />
        <FreeShippingBar total={summary.subtotal} freeShipping={summary.freeShipping} />

        <div className="grid grid-cols-1 lg:grid-cols-[1fr_420px] gap-8 lg:gap-10 items-start">

          <div>
            {/* Desktop table */}
            <div className="hidden md:block bg-[var(--tn-bg-surface)] border border-[var(--tn-border)]">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[var(--tn-border)]">
                    <th className="p-4 text-[11px] uppercase tracking-[0.14em] text-[var(--tn-fg-3)] font-medium">
                      Sản phẩm
                    </th>
                    <th className="p-4 text-[11px] uppercase tracking-[0.14em] text-[var(--tn-fg-3)] font-medium text-center">
                      Số lượng
                    </th>
                    <th className="p-4 text-[11px] uppercase tracking-[0.14em] text-[var(--tn-fg-3)] font-medium text-right">
                      Thành tiền
                    </th>
                    <th className="p-4 w-12" />
                  </tr>
                </thead>
                <tbody>
                  {cart.items.map((item) => (
                    <CartRow key={item.id} item={item} />
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <div className="md:hidden bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] px-4">
              {cart.items.map((item) => (
                <CartRowMobile key={item.id} item={item} />
              ))}
            </div>

            {/* Gift wrap */}
            <div className="mt-4 border border-[var(--tn-border)] bg-[var(--tn-bg-surface)] p-4 md:p-5 flex items-center justify-between gap-4">
              <div>
                <p className="text-[14px] font-medium text-[var(--tn-fg-1)]">
                  🎁 Gói quà hoàng gia · <span className="text-[var(--tn-success)]">Miễn phí</span>
                </p>
                <p className="text-[12px] text-[var(--tn-fg-3)] mt-1 leading-relaxed">
                  Hộp lụa kèm thiệp viết tay theo phong cách của bạn.
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={cart.giftWrap}
                  onChange={(e) => cart.setGiftWrap(e.target.checked)}
                />
                <div className="w-11 h-6 bg-[var(--tn-border)] rounded-pill peer-checked:bg-[var(--tn-primary)] transition-colors" />
                <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-white rounded-circle shadow peer-checked:translate-x-5 transition-transform" />
              </label>
            </div>

            <Link
              href="/"
              className="inline-block mt-5 text-[13px] text-[var(--tn-fg-2)] hover:text-[var(--tn-fg-1)] transition-colors"
            >
              ← Tiếp tục mua sắm
            </Link>
          </div>

          {/* Summary */}
          <div className="lg:sticky lg:top-24">
            <div className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-6">
              <h2 className="text-[16px] font-semibold text-[var(--tn-fg-1)] mb-6">Tóm tắt đơn hàng</h2>

              <div className="flex gap-2 mb-2">
                <Input
                  placeholder="Mã giảm giá"
                  value={voucherInput}
                  onChange={(e) => {
                    setVoucherInput(e.target.value.toUpperCase());
                    setVoucherError(null);
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyVoucher()}
                  className="text-[13px] flex-1"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleApplyVoucher}
                  disabled={!sessionReady || !voucherInput.trim() || voucherApplying}
                  className="whitespace-nowrap"
                >
                  {voucherApplying ? '…' : 'Áp dụng'}
                </Button>
              </div>
              {voucherError && (
                <p className="text-[11px] text-red-500 mb-3 font-body">{voucherError}</p>
              )}

              {cart.appliedVoucher && summary.voucherDiscount > 0 && (
                <div className="mb-5 flex items-center gap-2 px-[10px] py-[6px] border border-dashed border-[var(--tn-primary)] text-[var(--tn-primary)] text-[11px] font-medium w-fit rounded-button">
                  <span>
                    {cart.appliedVoucher} · -{formatVND(summary.voucherDiscount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => cart.clearVoucher()}
                    className="opacity-60 hover:opacity-100 ml-1"
                    aria-label="Bỏ mã"
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="space-y-3 pb-6 border-b border-[var(--tn-border)] text-[14px]">
                <div className="flex justify-between items-baseline gap-4">
                  <span className="text-[var(--tn-fg-2)]">Tạm tính</span>
                  <div className="text-right">
                    <span className="font-medium text-[var(--tn-fg-1)]">
                      {formatVND(summary.subtotal)}
                    </span>
                    {summary.productSavings > 0 && (
                      <p className="text-[12px] text-[var(--tn-fg-3)] line-through mt-0.5">
                        {formatVND(summary.originalSubtotal)}
                      </p>
                    )}
                  </div>
                </div>
                {summary.voucherDiscount > 0 && (
                  <div className="flex justify-between">
                    <span className="text-[var(--tn-fg-2)]">Voucher</span>
                    <span className="text-[var(--tn-success)] font-medium">
                      -{formatVND(summary.voucherDiscount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-[var(--tn-fg-2)]">Vận chuyển</span>
                  <span
                    className={cn(
                      'font-medium',
                      summary.freeShipping ? 'text-[var(--tn-success)]' : 'text-[var(--tn-fg-1)]'
                    )}
                  >
                    {summary.freeShipping ? 'Miễn phí' : formatVND(summary.shipping)}
                  </span>
                </div>
              </div>

              <div className="pt-6 mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-[15px] font-medium text-[var(--tn-fg-1)]">Tổng cộng</span>
                  <span className="font-display italic text-[28px] text-[var(--tn-primary)] leading-none">
                    {formatVND(summary.total)}
                  </span>
                </div>
                {summary.totalSavings > 0 && (
                  <p className="text-[12px] text-[var(--tn-success)] text-right mt-2">
                    Tiết kiệm {formatVND(summary.totalSavings)}
                  </p>
                )}
              </div>

              <Link href="/thanh-toan" className="block mt-6">
                <Button variant="primary" size="lg" fullWidth>
                  Tiến hành thanh toán →
                </Button>
              </Link>

              <p className="text-[11px] text-[var(--tn-fg-3)] text-center mt-4">
                Thanh toán bảo mật bởi VISA · MoMo · ZaloPay
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky — M04 */}
      <div className="md:hidden fixed bottom-14 left-0 right-0 z-30 bg-[var(--tn-bg-surface)] border-t border-[var(--tn-border)] px-4 py-3 flex items-center justify-between gap-4 shadow-[0_-4px_24px_rgba(42,37,32,0.08)]">
        <div>
          <p className="text-[11px] text-[var(--tn-fg-3)] uppercase tracking-[0.1em]">Tổng cộng</p>
          <p className="font-display italic text-[22px] text-[var(--tn-primary)] leading-none">
            {formatVND(summary.total)}
          </p>
        </div>
        <Button variant="primary" size="md" className="!px-6" onClick={() => router.push('/thanh-toan')}>
          Thanh toán →
        </Button>
      </div>
    </div>
  );
}
