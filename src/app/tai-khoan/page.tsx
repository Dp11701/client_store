'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Button, { buttonVariants } from '@/components/ui/Button';
import Link from 'next/link';
import { ArrowRight, ChevronDown } from 'lucide-react';
import Input from '@/components/ui/Input';
import { useAuthStore } from '@/store/auth';
import { useCartStore } from '@/store/cart';
import { useWishlistStore } from '@/store/wishlist';
import { fetchMyOrders, fetchVouchers, type MyOrderSummary } from '@/lib/api';
import { formatOrderStatus, orderStatusColor } from '@/lib/order-status';
import {
  computeOrderStats,
  PAYMENT_METHOD_LABELS,
  SHIPPING_METHOD_LABELS,
} from '@/lib/order-stats';
import type { Voucher } from '@/types';
import { formatVND, cn } from '@/lib/utils';
import { resolveProductImageUrl } from '@/lib/product';

const TIERS = [
  { id: 'silver', label: 'Bạc', min: 0, max: 24_999, color: '#9CA3AF' },
  { id: 'platinum', label: 'Bạch Kim', min: 25_000, max: 49_999, color: '#8B6B43' },
  { id: 'diamond', label: 'Kim Cương', min: 50_000, max: Infinity, color: '#6B7FD7' },
] as const;

function getTierLabel(tier: string) {
  return TIERS.find((t) => t.id === tier)?.label ?? tier;
}

function getTierProgress(points: number, tier: string) {
  const current = TIERS.find((t) => t.id === tier);
  const next = TIERS.find((t) => t.min > (current?.min ?? 0));
  if (!next || !current) return { pct: 100, nextLabel: null, remaining: 0 };
  const pct = Math.min(100, ((points - current.min) / (next.min - current.min)) * 100);
  return { pct, nextLabel: next.label, remaining: next.min - points };
}

type Tab = 'overview' | 'orders' | 'addresses' | 'vouchers' | 'profile';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Tổng quan' },
  { id: 'orders', label: 'Đơn hàng' },
  { id: 'addresses', label: 'Địa chỉ' },
  { id: 'vouchers', label: 'Voucher' },
  { id: 'profile', label: 'Thông tin' },
];

function InfoRow({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-baseline gap-0.5 sm:gap-4 py-3 border-b border-[var(--tn-border)] last:border-0">
      <dt className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-3)] sm:w-36 shrink-0">
        {label}
      </dt>
      <dd className="text-[14px] font-body text-[var(--tn-fg-1)] break-words">{value || 'Chưa có'}</dd>
    </div>
  );
}

function OrderCard({ order, defaultOpen = false }: Readonly<{ order: MyOrderSummary; defaultOpen?: boolean }>) {
  const [open, setOpen] = useState(defaultOpen);
  const status = formatOrderStatus(order.orderStatus, order.paymentStatus);
  const date = order.createdAt
    ? new Date(order.createdAt).toLocaleString('vi-VN', { dateStyle: 'medium', timeStyle: 'short' })
    : 'Chưa rõ';
  const addr = order.shippingAddress;

  return (
    <article className="bg-[var(--tn-bg-surface)]">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="w-full p-5 md:p-6 text-left flex flex-wrap items-start justify-between gap-4"
      >
        <div className="min-w-0">
          <p className="font-mono text-[13px] text-[var(--tn-fg-1)]">
            #{order.orderCode}
          </p>
          <p className="text-[12px] text-[var(--tn-fg-3)] font-body mt-1">
            {date}, {order.items.length} sản phẩm
          </p>
          <div className="flex gap-2 mt-3 overflow-x-auto">
            {order.items.slice(0, 5).map((item, i) => (
              <div
                key={`${item.title}-${i}`}
                className="relative w-12 h-16 shrink-0 bg-[var(--tn-accent-soft)]"
              >
                {item.image ? (
                  <Image src={resolveProductImageUrl(item.image)} alt={item.title} fill sizes="48px" className="object-cover" />
                ) : null}
              </div>
            ))}
          </div>
        </div>
        <div className="text-right shrink-0">
          <p className="font-mono text-[14px] text-[var(--tn-fg-1)]">
            {formatVND(order.total)}
          </p>
          <p className={cn('text-[12px] font-body mt-1', orderStatusColor(status))}>{status}</p>
          <p className="inline-flex items-center gap-1 text-[11.5px] text-[var(--tn-fg-3)] mt-2">
            {open ? 'Thu gọn' : 'Chi tiết'}
            <ChevronDown
              size={13}
              strokeWidth={1.5}
              className={cn('transition-transform duration-fast', open && 'rotate-180')}
              aria-hidden
            />
          </p>
        </div>
      </button>

      {open && (
        <div className="px-5 md:px-6 pb-6 pt-0 border-t border-[var(--tn-border)] space-y-5">
          <dl className="grid sm:grid-cols-2 gap-x-8 gap-y-1 pt-4">
            <InfoRow
              label="Thanh toán"
              value={PAYMENT_METHOD_LABELS[order.paymentMethod] ?? order.paymentMethod}
            />
            <InfoRow
              label="Vận chuyển"
              value={SHIPPING_METHOD_LABELS[order.shippingMethod ?? ''] ?? order.shippingMethod ?? 'Chưa rõ'}
            />
            {order.transferContent && (
              <InfoRow label="Nội dung CK" value={order.transferContent} />
            )}
            {order.voucherCode && (
              <InfoRow
                label="Voucher"
                value={`${order.voucherCode}${order.voucherDiscount ? ` (-${formatVND(order.voucherDiscount)})` : ''}`}
              />
            )}
          </dl>

          {addr && (
            <div>
              <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-3)] mb-2">
                Địa chỉ giao hàng
              </p>
              <p className="text-[14px] text-[var(--tn-fg-1)] font-body">
                {order.customer.name}, {order.customer.phone}
              </p>
              <p className="text-[13px] text-[var(--tn-fg-2)] font-body mt-1">
                {addr.address}, {addr.ward}, {addr.district}, {addr.province}
              </p>
            </div>
          )}

          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.12em] text-[var(--tn-fg-3)] mb-3">
              Sản phẩm
            </p>
            <ul className="space-y-3">
              {order.items.map((item, i) => (
                <li key={`${item.title}-${i}`} className="flex gap-3 items-center">
                  <div className="relative w-12 h-16 shrink-0 bg-[var(--tn-accent-soft)]">
                    {item.image ? (
                      <Image src={resolveProductImageUrl(item.image)} alt={item.title} fill sizes="48px" className="object-cover" />
                    ) : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-medium text-[17px] leading-[1.2] text-[var(--tn-fg-1)] truncate">{item.title}</p>
                    <p className="font-mono text-[11px] text-[var(--tn-fg-3)] mt-0.5">
                      {[item.color, item.size].filter(Boolean).join(' / ')}
                      {item.quantity > 1 ? ` x${item.quantity}` : ''}
                    </p>
                  </div>
                  <p className="font-mono text-[12.5px] text-[var(--tn-fg-1)] shrink-0">
                    {formatVND(item.price * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-[var(--tn-border)] space-y-2 text-[13px] font-body">
            {order.subtotal != null && (
              <div className="flex justify-between text-[var(--tn-fg-2)]">
                <span>Tạm tính</span>
                <span className="font-mono text-[12.5px]">{formatVND(order.subtotal)}</span>
              </div>
            )}
            {order.voucherDiscount != null && order.voucherDiscount > 0 && (
              <div className="flex justify-between text-[var(--tn-success)]">
                <span>Giảm giá</span>
                <span>-{formatVND(order.voucherDiscount)}</span>
              </div>
            )}
            {order.shippingCost != null && (
              <div className="flex justify-between text-[var(--tn-fg-2)]">
                <span>Phí vận chuyển</span>
                <span>{order.shippingCost === 0 ? 'Miễn phí' : formatVND(order.shippingCost)}</span>
              </div>
            )}
            {order.taxAmount != null && order.taxAmount > 0 && (
              <div className="flex justify-between text-[var(--tn-fg-2)]">
                <span>Thuế VAT</span>
                <span className="font-mono text-[12.5px]">{formatVND(order.taxAmount)}</span>
              </div>
            )}
            <div className="flex justify-between font-medium text-[var(--tn-fg-1)] pt-1">
              <span>Tổng cộng</span>
              <span className="font-mono text-[12.5px]">{formatVND(order.total)}</span>
            </div>
          </div>

          {order.note && (
            <p className="text-[12.5px] text-[var(--tn-fg-2)] font-body">
              Ghi chú: {order.note}
            </p>
          )}

          {order.paymentStatus === 'pending' && order.paymentMethod === 'vietqr' && (
            <Link
              href={`/thanh-toan/cho-thanh-toan?code=${order.orderCode}`}
              className={buttonVariants({ variant: 'primary', size: 'sm' })}
            >
              Thanh toán ngay
            </Link>
          )}
        </div>
      )}
    </article>
  );
}

export default function AccountPage() {
  const auth = useAuthStore();
  const cart = useCartStore();
  const wishlist = useWishlistStore();
  const [tab, setTab] = useState<Tab>('overview');
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [orders, setOrders] = useState<MyOrderSummary[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileForm, setProfileForm] = useState({
    name: '',
    email: '',
    phone: '',
  });

  useEffect(() => {
    if (!auth.sessionReady) return;
    void auth.refreshProfile();
    fetchVouchers().then(setVouchers);
    fetchMyOrders()
      .then(setOrders)
      .finally(() => setOrdersLoading(false));
  }, [auth.sessionReady]);

  useEffect(() => {
    if (!auth.user) return;
    setProfileForm({
      name: auth.user.name,
      email: auth.user.email,
      phone: auth.user.phone,
    });
  }, [auth.user]);

  const orderStats = useMemo(() => computeOrderStats(orders), [orders]);

  if (!auth.sessionReady || !auth.user) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-[15px] text-[var(--tn-fg-3)]">Đang tải tài khoản…</p>
      </div>
    );
  }

  const user = auth.user;
  const tier = user.tier as 'silver' | 'platinum' | 'diamond';
  const progress = getTierProgress(user.points, tier);
  const memberDate = new Date(user.memberSince).toLocaleDateString('vi-VN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMsg(null);
    const ok = await auth.saveProfile({
      name: profileForm.name.trim(),
      email: profileForm.email.trim(),
      phone: profileForm.phone.trim(),
    });
    setProfileSaving(false);
    setProfileMsg(ok ? 'Đã lưu thông tin.' : 'Không thể lưu. Vui lòng thử lại.');
  }

  return (
    <div className="bg-[var(--tn-bg-page)] min-h-[100dvh] pb-20 md:pb-0">
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 pt-10 md:pt-14">
        <h1 className="font-display font-medium text-[40px] md:text-[56px] leading-[1.1] text-[var(--tn-fg-1)] break-words">
          Xin chào, <em className="text-[var(--tn-fg-2)]">{user.name}</em>
        </h1>
        <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--tn-fg-3)] mt-4">
          Thành viên từ {memberDate} / Hạng {getTierLabel(tier)}
          {user.profileCompleted ? '' : ' / Chưa hoàn thiện hồ sơ'}
        </p>

        <nav className="flex gap-2 overflow-x-auto mt-8 md:mt-10 pb-1" aria-label="Tài khoản">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={cn(
                'px-4 py-2 text-[12.5px] whitespace-nowrap border rounded-pill transition-colors duration-fast',
                tab === id
                  ? 'bg-[var(--tn-fg-1)] text-[var(--tn-bg-surface)] border-[var(--tn-fg-1)]'
                  : 'border-[var(--tn-border-strong)] text-[var(--tn-fg-2)] hover:border-[var(--tn-fg-1)] hover:text-[var(--tn-fg-1)]',
              )}
              aria-current={tab === id ? 'page' : undefined}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      <div className="max-w-[1400px] mx-auto px-5 md:px-10 py-8 md:py-12">
      <div className="max-w-[920px]">
        {tab === 'overview' && (
          <div className="space-y-12 md:space-y-14">
            {/* Tổng hợp đơn hàng */}
            <section>
              <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)] mb-4">
                Tổng hợp đơn hàng
              </h2>
              <dl className="grid grid-cols-2 md:grid-cols-4 gap-x-6 border-t border-[var(--tn-border-strong)]">
                {[
                  { label: 'Tổng đơn', value: String(orderStats.totalOrders) },
                  { label: 'Đã chi tiêu', value: formatVND(orderStats.totalSpent) },
                  { label: 'Chờ thanh toán', value: String(orderStats.pendingPayment) },
                  { label: 'Sản phẩm đã mua', value: String(orderStats.totalItems) },
                ].map(({ label, value }) => (
                  <div key={label} className="py-5 flex flex-col-reverse gap-2 min-w-0">
                    <dt className="font-mono text-[10.5px] text-[var(--tn-fg-3)] uppercase tracking-[0.12em]">
                      {label}
                    </dt>
                    <dd className="font-display font-medium text-[30px] md:text-[36px] text-[var(--tn-fg-1)] leading-none truncate">
                      {value}
                    </dd>
                  </div>
                ))}
              </dl>
              <dl className="grid sm:grid-cols-2 gap-x-12 border-t border-[var(--tn-border)]">
                {[
                  { label: 'Đang xử lý', value: String(orderStats.inProgress) },
                  { label: 'Đã giao', value: String(orderStats.delivered) },
                  { label: 'Giá trị trung bình mỗi đơn', value: formatVND(orderStats.avgOrderValue) },
                  { label: 'Yêu thích', value: String(wishlist.items.length) },
                  { label: 'Trong giỏ hàng', value: String(cart.getTotalItems()) },
                  {
                    label: 'Voucher khả dụng',
                    value: String(vouchers.filter((v) => v.isActive && v.isPublic !== false).length),
                  },
                ].map(({ label, value }) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 py-3">
                    <dt className="text-[13.5px] text-[var(--tn-fg-2)]">{label}</dt>
                    <dd className="font-mono text-[13px] text-[var(--tn-fg-1)]">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>

            {/* Thông tin tài khoản */}
            <section>
              <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)] mb-4">
                Thông tin tài khoản
              </h2>
              <dl>
                <InfoRow label="Họ tên" value={user.name} />
                <InfoRow label="Email" value={user.email} />
                <InfoRow label="Điện thoại" value={user.phone} />
                <InfoRow
                  label="Loại tài khoản"
                  value={user.type === 'registered' ? 'Thành viên' : 'Khách (theo thiết bị)'}
                />
                <InfoRow label="Ngày tham gia" value={memberDate} />
                <InfoRow
                  label="Địa chỉ"
                  value={
                    user.shippingAddress
                      ? `${user.shippingAddress.address}, ${user.shippingAddress.ward}, ${user.shippingAddress.district}, ${user.shippingAddress.province}`
                      : 'Chưa có, sẽ lưu sau đơn đầu tiên'
                  }
                />
              </dl>
              <button
                type="button"
                onClick={() => setTab('profile')}
                className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-body text-[var(--tn-fg-2)] hover:text-[var(--tn-fg-1)] transition-colors"
              >
                Chỉnh sửa thông tin
                <ArrowRight size={14} strokeWidth={1.5} aria-hidden />
              </button>
            </section>

            {/* Hạng thành viên */}
            <section className="border-t border-[var(--tn-border-strong)] pt-6">
              <div className="flex items-end justify-between gap-6 mb-6">
                <h2 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-[var(--tn-fg-1)]">
                  Hạng <em className="text-[var(--tn-fg-2)]">{getTierLabel(tier)}</em>
                </h2>
                <div className="text-right pb-1.5">
                  <p className="font-mono text-[10.5px] text-[var(--tn-fg-3)] uppercase tracking-[0.12em] mb-1.5">
                    Điểm tích luỹ
                  </p>
                  <p className="font-mono text-[20px] text-[var(--tn-fg-1)] leading-none">
                    {user.points.toLocaleString('vi-VN')}
                  </p>
                </div>
              </div>
              {progress.nextLabel ? (
                <>
                  <div className="h-px bg-[var(--tn-border-strong)] mb-3">
                    <div
                      className="h-[2px] -translate-y-px bg-[var(--tn-fg-1)] transition-all duration-slow"
                      style={{ width: `${progress.pct}%` }}
                    />
                  </div>
                  <p className="text-[13px] text-[var(--tn-fg-2)] font-body">
                    Cần thêm{' '}
                    <span className="font-mono text-[12.5px] text-[var(--tn-fg-1)]">
                      {progress.remaining.toLocaleString('vi-VN')} điểm
                    </span>{' '}
                    để lên hạng {progress.nextLabel}
                  </p>
                </>
              ) : (
                <p className="text-[13px] text-[var(--tn-fg-2)] font-body">Bạn đang ở hạng cao nhất.</p>
              )}
            </section>

            {/* Đơn gần đây */}
            <section>
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)]">
                  Đơn hàng gần đây
                </h2>
                <button
                  type="button"
                  onClick={() => setTab('orders')}
                  className="inline-flex items-center gap-1.5 text-[13px] font-body text-[var(--tn-fg-2)] hover:text-[var(--tn-fg-1)] transition-colors"
                >
                  Xem tất cả
                  <ArrowRight size={14} strokeWidth={1.5} aria-hidden />
                </button>
              </div>
              {ordersLoading ? (
                <p className="text-[14px] text-[var(--tn-fg-3)]">Đang tải…</p>
              ) : orders.length === 0 ? (
                <p className="text-[14px] text-[var(--tn-fg-2)]">Chưa có đơn hàng.</p>
              ) : (
                <div className="space-y-3">
                  {orders.slice(0, 3).map((order) => (
                    <OrderCard key={order.orderCode} order={order} />
                  ))}
                </div>
              )}
            </section>
          </div>
        )}

        {tab === 'orders' && (
          <div>
            <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)] mb-2">
              Lịch sử đơn hàng ({orderStats.totalOrders})
            </h2>
            <p className="text-[13px] text-[var(--tn-fg-3)] font-body mb-6">
              Tổng chi tiêu {formatVND(orderStats.totalSpent)} cho {orderStats.totalItems} sản phẩm
            </p>
            {ordersLoading ? (
              <p className="text-[14px] text-[var(--tn-fg-3)]">Đang tải…</p>
            ) : orders.length === 0 ? (
              <div className="text-center py-12 space-y-3">
                <p className="text-[14px] text-[var(--tn-fg-2)]">Chưa có đơn hàng.</p>
                <Link href="/" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
                  Mua sắm ngay
                </Link>
              </div>
            ) : (
              <div className="space-y-3">
                {orders.map((order) => (
                  <OrderCard key={order.orderCode} order={order} />
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'addresses' && (
          <div>
            <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)] mb-6">
              Sổ địa chỉ
            </h2>
            {user.shippingAddress ? (
              <div className="bg-[var(--tn-bg-surface)] p-6">
                <div className="flex items-center gap-2 mb-2">
                  <p className="font-body text-[14px] font-semibold text-[var(--tn-fg-1)]">{user.name}</p>
                  <span className="px-2.5 py-0.5 font-mono text-[10px] text-[var(--tn-fg-1)] border border-[var(--tn-border-strong)] rounded-pill uppercase tracking-[0.1em]">
                    Mặc định
                  </span>
                </div>
                <p className="text-[13px] text-[var(--tn-fg-2)] font-body">{user.phone}</p>
                <p className="text-[13px] text-[var(--tn-fg-2)] font-body mt-1">
                  {user.shippingAddress.address}, {user.shippingAddress.ward},{' '}
                  {user.shippingAddress.district}, {user.shippingAddress.province}
                </p>
                <p className="text-[12px] text-[var(--tn-fg-3)] mt-4 font-body">
                  Địa chỉ được cập nhật tự động từ đơn hàng gần nhất.
                </p>
              </div>
            ) : (
              <p className="text-[14px] text-[var(--tn-fg-2)]">
                Địa chỉ sẽ được lưu sau đơn hàng đầu tiên.
              </p>
            )}
          </div>
        )}

        {tab === 'vouchers' && (
          <div>
            <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)] mb-6">
              Voucher khả dụng ({vouchers.filter((v) => v.isActive && v.isPublic !== false).length})
            </h2>
            <div className="space-y-4">
              {vouchers.filter((v) => v.isActive && v.isPublic !== false).map((v) => {
                const used = v.maxUses ? Math.round((v.usedCount / v.maxUses) * 100) : 0;
                const expiry = new Date(v.expiresAt);
                const expired = expiry < new Date();
                return (
                  <div
                    key={v.id}
                    className={cn(
                      'bg-[var(--tn-bg-surface)] p-6 flex items-center justify-between gap-4',
                      expired && 'opacity-50',
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <span className="font-mono text-[13px] font-medium tracking-[0.06em] text-[var(--tn-fg-1)]">
                          {v.code}
                        </span>
                        <span className="font-display font-medium text-[22px] leading-none text-[var(--tn-fg-1)]">
                          {v.discountType === 'percentage'
                            ? `-${v.discount}%`
                            : formatVND(v.discount)}
                        </span>
                      </div>
                      <p className="text-[12px] text-[var(--tn-fg-2)] font-body">{v.description}</p>
                      {v.minPurchase && (
                        <p className="text-[11px] text-[var(--tn-fg-3)] font-body mt-1">
                          Đơn tối thiểu {formatVND(v.minPurchase)}
                        </p>
                      )}
                      {v.minItems ? (
                        <p className="text-[11px] text-[var(--tn-fg-3)] font-body mt-1">
                          Đơn từ {v.minItems} sản phẩm
                        </p>
                      ) : null}
                      {v.oncePerUser && (
                        <p className="text-[11px] text-[var(--tn-fg-3)] font-body mt-1">
                          Mỗi tài khoản chỉ dùng 1 lần
                        </p>
                      )}
                      {v.maxUses && (
                        <div className="mt-3">
                          <div className="h-px bg-[var(--tn-border-strong)]">
                            <div
                              className="h-[2px] -translate-y-px bg-[var(--tn-fg-1)]"
                              style={{ width: `${used}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-[var(--tn-fg-3)] font-body mt-1">
                            Đã dùng {v.usedCount}/{v.maxUses}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={cn(
                          'text-[11px] font-body mb-3',
                          expired ? 'text-[var(--tn-danger)]' : 'text-[var(--tn-fg-3)]',
                        )}
                      >
                        {expired ? 'Đã hết hạn' : `HSD: ${expiry.toLocaleDateString('vi-VN')}`}
                      </p>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={expired}
                        onClick={() => navigator.clipboard?.writeText(v.code)}
                      >
                        Sao chép
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'profile' && (
          <div className="max-w-md">
            <h2 className="font-display font-medium text-[26px] leading-[1.15] text-[var(--tn-fg-1)] mb-6">
              Thông tin cá nhân
            </h2>
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <Input
                label="Họ và tên"
                value={profileForm.name}
                onChange={(e) => setProfileForm((f) => ({ ...f, name: e.target.value }))}
                required
              />
              <Input
                label="Email"
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm((f) => ({ ...f, email: e.target.value }))}
              />
              <Input
                label="Số điện thoại"
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm((f) => ({ ...f, phone: e.target.value }))}
              />
              {user.shippingAddress && (
                <div className="p-4 bg-[var(--tn-bg-surface)] rounded-button text-[13px] text-[var(--tn-fg-2)] font-body">
                  <p className="font-medium text-[var(--tn-fg-1)] mb-1">Địa chỉ giao hàng</p>
                  <p>
                    {user.shippingAddress.address}, {user.shippingAddress.ward},{' '}
                    {user.shippingAddress.district}, {user.shippingAddress.province}
                  </p>
                  <p className="text-[11px] text-[var(--tn-fg-3)] mt-2">
                    Cập nhật địa chỉ khi đặt hàng mới.
                  </p>
                </div>
              )}
              {profileMsg && (
                <p
                  className={cn(
                    'text-[13px] font-body',
                    profileMsg.startsWith('Đã') ? 'text-[var(--tn-success)]' : 'text-[var(--tn-danger)]',
                  )}
                >
                  {profileMsg}
                </p>
              )}
              <div className="pt-2 flex flex-wrap gap-3">
                <Button type="submit" variant="primary" size="md" disabled={profileSaving}>
                  {profileSaving ? 'Đang lưu…' : 'Lưu thay đổi'}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={() => {
                    auth.logout();
                    globalThis.location.href = '/';
                  }}
                >
                  Xoá phiên khách
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
      </div>
    </div>
  );
}
