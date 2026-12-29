'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Gift, Minus, Plus, Truck, X } from 'lucide-react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import EmptyState from '@/components/ui/EmptyState';
import CheckoutSteps from '@/components/checkout/CheckoutSteps';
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
    <div className="mb-8 md:mb-10">
      <div className="flex items-center gap-2.5 mb-3">
        <Truck size={17} strokeWidth={1.5} className="text-[var(--tn-fg-2)] shrink-0" aria-hidden />
        <p className="text-[13px] md:text-[14px] text-[var(--tn-fg-2)]">
          {freeShipping ? (
            <>
              Bạn được <strong className="text-[var(--tn-fg-1)] font-medium">miễn phí vận chuyển</strong>
            </>
          ) : (
            <>
              Mua thêm <strong className="text-[var(--tn-fg-1)] font-medium font-mono">{formatVND(remain)}</strong> để
              được miễn phí vận chuyển
            </>
          )}
        </p>
      </div>
      <div className="h-px bg-[var(--tn-border-strong)]">
        <div
          className={cn(
            'h-[2px] -translate-y-px transition-all duration-normal',
            freeShipping ? 'bg-[var(--tn-success)] w-full' : 'bg-[var(--tn-fg-1)]'
          )}
          style={freeShipping ? undefined : { width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

function QuantityStepper({
  quantity,
  onChange,
  compact = false,
}: Readonly<{ quantity: number; onChange: (next: number) => void; compact?: boolean }>) {
  const cell = compact ? 'w-8' : 'w-9';
  return (
    <div
      className={cn(
        'inline-flex items-center border border-[var(--tn-border-strong)] rounded-button overflow-hidden',
        compact ? 'h-8' : 'h-10'
      )}
    >
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        className={cn(cell, 'h-full flex items-center justify-center hover:bg-[var(--tn-bg-elevated)] transition-colors')}
        aria-label="Giảm số lượng"
      >
        <Minus size={14} strokeWidth={1.5} aria-hidden />
      </button>
      <span className={cn(cell, 'text-center font-mono text-[13px]')}>{quantity}</span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        className={cn(cell, 'h-full flex items-center justify-center hover:bg-[var(--tn-bg-elevated)] transition-colors')}
        aria-label="Tăng số lượng"
      >
        <Plus size={14} strokeWidth={1.5} aria-hidden />
      </button>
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
    <tr className="border-b border-[var(--tn-border)]">
      <td className="py-6 pr-4 align-top">
        <div className="flex gap-5">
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
            <Link
              href={`/san-pham/${item.product.slug}`}
              className="font-display font-medium text-[22px] text-[var(--tn-fg-1)] hover:text-[var(--tn-fg-2)] transition-colors leading-[1.2]"
            >
              {item.product.title}
            </Link>
            <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-[11.5px]">
              <dt className="uppercase tracking-[0.1em] text-[var(--tn-fg-3)]">Màu</dt>
              <dd className="text-[var(--tn-fg-1)]">{item.color}</dd>
              <dt className="uppercase tracking-[0.1em] text-[var(--tn-fg-3)]">Size</dt>
              <dd className="text-[var(--tn-fg-1)]">{item.size}</dd>
            </dl>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3">
              <button
                type="button"
                onClick={saveToWishlist}
                disabled={inWishlist}
                className="text-[12px] text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)] transition-colors underline underline-offset-2 disabled:opacity-50"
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

      <td className="py-6 px-4 text-center align-middle">
        <QuantityStepper quantity={item.quantity} onChange={(q) => updateQuantity(item.id, q)} />
      </td>

      <td className="py-6 pl-4 text-right align-middle whitespace-nowrap font-mono">
        <span className="text-[13.5px] text-[var(--tn-fg-1)]">{formatVND(lineTotal)}</span>
        {item.product.originalPrice && lineOriginal > lineTotal && (
          <p className="text-[12px] text-[var(--tn-fg-3)] line-through mt-0.5">
            {formatVND(lineOriginal)}
          </p>
        )}
      </td>

      <td className="py-6 pl-3 align-middle">
        <button
          type="button"
          onClick={() => removeItem(item.id)}
          className="w-8 h-8 flex items-center justify-center rounded-circle hover:bg-[var(--tn-bg-elevated)] text-[var(--tn-fg-3)] hover:text-[var(--tn-danger)] transition-colors"
          aria-label={`Xóa ${item.product.title}`}
        >
          <X size={16} strokeWidth={1.5} aria-hidden />
        </button>
      </td>
    </tr>
  );
}

function CartRowMobile({ item }: Readonly<{ item: CartItem }>) {
  const { removeItem, updateQuantity } = useCartStore();

  return (
    <div className="flex gap-4 py-5 border-b border-[var(--tn-border)]">
      <Link
        href={`/san-pham/${item.product.slug}`}
        className="relative w-[88px] h-[118px] flex-shrink-0 bg-[var(--tn-accent-soft)] overflow-hidden"
      >
        <Image src={resolveProductImageUrl(item.product.image)} alt={item.product.title} fill sizes="88px" className="object-cover" />
      </Link>
      <div className="flex-1 min-w-0 flex flex-col">
        <Link
          href={`/san-pham/${item.product.slug}`}
          className="font-display font-medium text-[19px] text-[var(--tn-fg-1)] leading-[1.2] line-clamp-2"
        >
          {item.product.title}
        </Link>
        <p className="font-mono text-[11px] text-[var(--tn-fg-3)] mt-1.5">
          {item.color} / Size {item.size}
        </p>
        <div className="flex items-center justify-between mt-auto pt-3">
          <QuantityStepper compact quantity={item.quantity} onChange={(q) => updateQuantity(item.id, q)} />
          <span className="font-mono text-[13px] text-[var(--tn-fg-1)]">
            {formatVND(item.product.price * item.quantity)}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => removeItem(item.id)}
        className="self-start p-1 text-[var(--tn-fg-3)] hover:text-[var(--tn-danger)]"
        aria-label={`Xóa ${item.product.title}`}
      >
        <X size={16} strokeWidth={1.5} aria-hidden />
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
        title="Giỏ hàng"
        accent="đang trống"
        description="Chọn một thiết kế trên thanh treo, nó sẽ nằm ở đây chờ bạn."
        actionLabel="Khám phá danh mục"
        actionHref="/danh-muc"
      />
    );
  }

  return (
    <div className="bg-[var(--tn-bg-page)] pb-28 md:pb-0">
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 py-8 md:py-14">
        <CheckoutSteps current={1} className="mb-8 md:mb-12 max-w-[560px]" />

        <div className="flex items-end justify-between gap-6 mb-8 md:mb-10">
          <h1 className="font-display font-medium text-[40px] md:text-[56px] leading-[1.1] text-[var(--tn-fg-1)]">
            Giỏ hàng <em className="text-[var(--tn-fg-2)]">của bạn</em>
          </h1>
          <p className="font-mono text-[11.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-3)] pb-2 md:pb-3 whitespace-nowrap">
            {String(summary.itemCount).padStart(2, '0')} sản phẩm
          </p>
        </div>

        <FreeShippingBar total={summary.subtotal} freeShipping={summary.freeShipping} />

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] gap-10 lg:gap-16 items-start">
          <div>
            {/* Desktop table */}
            <table className="hidden md:table w-full text-left">
              <thead>
                <tr className="border-b border-[var(--tn-border-strong)] font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--tn-fg-3)]">
                  <th className="pb-3 pr-4 font-normal">Sản phẩm</th>
                  <th className="pb-3 px-4 font-normal text-center">Số lượng</th>
                  <th className="pb-3 pl-4 font-normal text-right">Thành tiền</th>
                  <th className="pb-3 w-11" />
                </tr>
              </thead>
              <tbody>
                {cart.items.map((item) => (
                  <CartRow key={item.id} item={item} />
                ))}
              </tbody>
            </table>

            {/* Mobile list */}
            <div className="md:hidden border-t border-[var(--tn-border-strong)]">
              {cart.items.map((item) => (
                <CartRowMobile key={item.id} item={item} />
              ))}
            </div>

            {/* Gift wrap */}
            <div className="py-5 md:py-6 border-b border-[var(--tn-border)] flex items-center justify-between gap-4">
              <div className="flex gap-3.5">
                <Gift size={18} strokeWidth={1.5} className="text-[var(--tn-fg-2)] mt-0.5 shrink-0" aria-hidden />
                <div>
                  <p className="text-[14px] font-medium text-[var(--tn-fg-1)]">
                    Gói quà hoàng gia <span className="font-normal text-[var(--tn-success)] ml-1.5">Miễn phí</span>
                  </p>
                  <p className="text-[12.5px] text-[var(--tn-fg-3)] mt-1 leading-relaxed">
                    Hộp lụa kèm thiệp viết tay theo phong cách của bạn.
                  </p>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer flex-shrink-0">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={cart.giftWrap}
                  onChange={(e) => cart.setGiftWrap(e.target.checked)}
                />
                <span className="sr-only">Bật gói quà</span>
                <div className="w-11 h-6 bg-[var(--tn-border-strong)] rounded-pill peer-checked:bg-[var(--tn-fg-1)] peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--tn-fg-1)] transition-colors" />
                <div className="absolute left-0.5 top-0.5 w-5 h-5 bg-[var(--tn-bg-surface)] rounded-circle peer-checked:translate-x-5 transition-transform" />
              </label>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-2 mt-6 text-[13px] text-[var(--tn-fg-2)] hover:text-[var(--tn-fg-1)] transition-colors"
            >
              <ArrowLeft size={15} strokeWidth={1.5} aria-hidden />
              Tiếp tục mua sắm
            </Link>
          </div>

          {/* Summary */}
          <div className="lg:sticky lg:top-[calc(var(--tn-header-h)+24px)]">
            <div className="bg-[var(--tn-bg-surface)] p-6 md:p-7">
              <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)] mb-6">
                Tóm tắt đơn hàng
              </h2>

              <div className="flex gap-2 mb-2">
                <Input
                  aria-label="Mã giảm giá"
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
                <p className="text-[12px] text-[var(--tn-danger)] mb-3 font-body">{voucherError}</p>
              )}

              {cart.appliedVoucher && summary.voucherDiscount > 0 && (
                <div className="mb-5 mt-3 inline-flex items-center gap-2 pl-3 pr-2 py-[5px] border border-[var(--tn-fg-1)] text-[var(--tn-fg-1)] font-mono text-[11px] rounded-pill">
                  <span>
                    {cart.appliedVoucher} -{formatVND(summary.voucherDiscount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => cart.clearVoucher()}
                    className="opacity-60 hover:opacity-100"
                    aria-label="Bỏ mã"
                  >
                    <X size={13} strokeWidth={1.5} aria-hidden />
                  </button>
                </div>
              )}

              <div className="space-y-3 pt-4 pb-6 border-b border-[var(--tn-border)] text-[14px]">
                <div className="flex justify-between items-baseline gap-4">
                  <span className="text-[var(--tn-fg-2)]">Tạm tính</span>
                  <div className="text-right font-mono text-[13px]">
                    <span className="text-[var(--tn-fg-1)]">{formatVND(summary.subtotal)}</span>
                    {summary.productSavings > 0 && (
                      <p className="text-[12px] text-[var(--tn-fg-3)] line-through mt-0.5">
                        {formatVND(summary.originalSubtotal)}
                      </p>
                    )}
                  </div>
                </div>
                {summary.voucherDiscount > 0 && (
                  <div className="flex justify-between items-baseline">
                    <span className="text-[var(--tn-fg-2)]">Voucher</span>
                    <span className="font-mono text-[13px] text-[var(--tn-success)]">
                      -{formatVND(summary.voucherDiscount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between items-baseline">
                  <span className="text-[var(--tn-fg-2)]">Vận chuyển</span>
                  <span
                    className={cn(
                      summary.freeShipping
                        ? 'text-[var(--tn-success)]'
                        : 'font-mono text-[13px] text-[var(--tn-fg-1)]'
                    )}
                  >
                    {summary.freeShipping ? 'Miễn phí' : formatVND(summary.shipping)}
                  </span>
                </div>
              </div>

              <div className="pt-6 mb-2">
                <div className="flex justify-between items-baseline">
                  <span className="text-[15px] font-medium text-[var(--tn-fg-1)]">Tổng cộng</span>
                  <span className="font-mono text-[22px] text-[var(--tn-fg-1)] leading-none">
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
                  <span className="inline-flex items-center gap-2.5">
                    Tiến hành thanh toán
                    <ArrowRight size={16} strokeWidth={1.5} aria-hidden />
                  </span>
                </Button>
              </Link>

              <p className="text-[11.5px] text-[var(--tn-fg-3)] text-center mt-4">
                Thanh toán bảo mật qua VISA, MoMo, ZaloPay
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky total. The bottom nav is hidden on this page, so it sits on the screen edge. */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[var(--tn-bg-page)] border-t border-[var(--tn-border)] px-5 pt-3 pb-[calc(12px+env(safe-area-inset-bottom,0px))] flex items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[10px] text-[var(--tn-fg-3)] uppercase tracking-[0.12em] mb-1">Tổng cộng</p>
          <p className="font-mono text-[17px] text-[var(--tn-fg-1)] leading-none">{formatVND(summary.total)}</p>
        </div>
        <Button variant="primary" size="md" onClick={() => router.push('/thanh-toan')}>
          <span className="inline-flex items-center gap-2">
            Thanh toán
            <ArrowRight size={15} strokeWidth={1.5} aria-hidden />
          </span>
        </Button>
      </div>
    </div>
  );
}
