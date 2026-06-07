'use client';

import { useEffect, useState } from 'react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useAuthStore } from '@/store/auth';
import { useCartStore } from '@/store/cart';
import { useWishlistStore } from '@/store/wishlist';
import { fetchVouchers } from '@/lib/api';
import type { Voucher } from '@/types';
import { formatVND, cn } from '@/lib/utils';

// ── Tier config ────────────────────────────────────────────────────────────────
const TIERS = [
  { id: 'silver',   label: 'Bạc',      min: 0,      max: 24_999,  color: '#9CA3AF' },
  { id: 'platinum', label: 'Bạch Kim', min: 25_000,  max: 49_999,  color: '#8B6B43' },
  { id: 'diamond',  label: 'Kim Cương', min: 50_000, max: Infinity, color: '#6B7FD7' },
] as const;

function getTierLabel(tier: string) {
  return TIERS.find((t) => t.id === tier)?.label ?? tier;
}

function getTierProgress(points: number, tier: string) {
  const current = TIERS.find((t) => t.id === tier);
  const next    = TIERS.find((t) => t.min > (current?.min ?? 0));
  if (!next || !current) return { pct: 100, nextLabel: null, remaining: 0 };
  const pct = Math.min(100, ((points - current.min) / (next.min - current.min)) * 100);
  return { pct, nextLabel: next.label, remaining: next.min - points };
}

// ── Tab types ─────────────────────────────────────────────────────────────────
type Tab = 'overview' | 'orders' | 'addresses' | 'vouchers' | 'profile';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview',   label: 'Tổng quan' },
  { id: 'orders',     label: 'Đơn hàng' },
  { id: 'addresses',  label: 'Địa chỉ' },
  { id: 'vouchers',   label: 'Voucher' },
  { id: 'profile',    label: 'Thông tin' },
];

// ── Mock orders ────────────────────────────────────────────────────────────────
const MOCK_ORDERS = [
  { id: 'TNG-842961', date: '15/05/2026', items: 3, total: 5_820_000, status: 'Đã giao' as const },
  { id: 'TNG-721048', date: '02/04/2026', items: 1, total: 2_680_000, status: 'Đã giao' as const },
  { id: 'TNG-609375', date: '18/02/2026', items: 2, total: 3_450_000, status: 'Đã giao' as const },
];

const STATUS_COLOR: Record<string, string> = {
  'Đang xử lý': 'text-[var(--tn-accent)]',
  'Đang giao':  'text-blue-500',
  'Đã giao':    'text-[var(--tn-success)]',
  'Đã huỷ':     'text-[var(--tn-danger)]',
};

// ── Helpers ────────────────────────────────────────────────────────────────────
function submitLabel(isLoading: boolean, mode: 'login' | 'signup'): string {
  if (isLoading) return 'Đang xử lý…';
  return mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản';
}

// ── Login form ────────────────────────────────────────────────────────────────
function LoginForm() {
  const auth = useAuthStore();
  const [email,    setEmail]    = useState('');
  const [password, setPassword] = useState('');
  const [error,    setError]    = useState('');
  const [mode,     setMode]     = useState<'login' | 'signup'>('login');
  const [name,     setName]     = useState('');

  async function handleSubmit(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'login') await auth.login(email, password);
      else await auth.signup(name, email, password);
    } catch {
      setError(mode === 'login' ? 'Email hoặc mật khẩu không đúng.' : 'Không thể tạo tài khoản.');
    }
  }

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <p className="text-eyebrow text-[var(--tn-fg-2)] mb-3 text-center">TÀI KHOẢN</p>
        <h1 className="font-display italic text-[36px] text-[var(--tn-fg-1)] text-center leading-tight mb-8">
          {mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'}
        </h1>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'signup' && (
            <Input
              label="Họ và tên"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Nguyễn Thị Lan"
              required
              autoComplete="name"
            />
          )}
          <Input
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="email@example.com"
            required
            autoComplete="email"
          />
          <Input
            label="Mật khẩu"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
            autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            error={error}
          />

          <Button
            type="submit"
            variant="primary"
            size="md"
            fullWidth
            disabled={auth.isLoading}
          >
            {submitLabel(auth.isLoading, mode)}
          </Button>
        </form>

        <p className="mt-6 text-center text-[13px] font-body text-[var(--tn-fg-2)]">
          {mode === 'login' ? 'Chưa có tài khoản?' : 'Đã có tài khoản?'}{' '}
          <button
            onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setError(''); }}
            className="text-[var(--tn-fg-1)] font-medium underline hover:opacity-70 transition-opacity"
          >
            {mode === 'login' ? 'Đăng ký' : 'Đăng nhập'}
          </button>
        </p>

        {/* Dev hint */}
        <p className="mt-4 text-center text-[11px] text-[var(--tn-fg-3)] font-body">
          Demo: nhập bất kỳ email + mật khẩu
        </p>
      </div>
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function AccountPage() {
  const auth     = useAuthStore();
  const cart     = useCartStore();
  const wishlist = useWishlistStore();
  const [tab, setTab] = useState<Tab>('overview');
  const [vouchers, setVouchers] = useState<Voucher[]>([]);

  useEffect(() => {
    if (tab !== 'vouchers') return;
    fetchVouchers().then(setVouchers);
  }, [tab]);

  if (!auth.isAuthenticated || !auth.user) return <LoginForm />;

  const user     = auth.user;
  const progress = getTierProgress(user.points, user.tier);

  // ── Stat cards ──
  const stats = [
    { label: 'Đơn hàng',    value: String(MOCK_ORDERS.length) },
    { label: 'Điểm thưởng', value: user.points.toLocaleString('vi-VN') },
    { label: 'Yêu thích',   value: String(wishlist.items.length) },
    { label: 'Giỏ hàng',    value: String(cart.getTotalItems()) },
  ];

  return (
    <div className="bg-[var(--tn-bg-page)] min-h-screen pb-20 md:pb-0">

      {/* ── Header ─────────────────────────────────────────────────────────── */}
      <div className="border-b border-[var(--tn-border)] px-6 md:px-12 pt-10 pb-0">
        <div className="flex items-center gap-5 mb-6">
          {/* Avatar */}
          <div className="w-14 h-14 rounded-full bg-[var(--tn-accent-soft)]
                          flex items-center justify-center flex-shrink-0">
            <span className="font-display italic text-[28px] text-[var(--tn-fg-1)]">
              {user.name.charAt(0)}
            </span>
          </div>
          <div>
            <h1 className="font-display italic text-[28px] md:text-[36px] text-[var(--tn-fg-1)] leading-tight">
              {user.name}
            </h1>
            <p className="text-[12px] text-[var(--tn-fg-3)] font-body mt-0.5">
              Thành viên từ {new Date(user.memberSince).getFullYear()} · Hạng {getTierLabel(user.tier)}
            </p>
          </div>
        </div>

        {/* Tab bar */}
        <nav className="flex gap-0 overflow-x-auto" aria-label="Tài khoản">
          {TABS.map(({ id, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={cn(
                'px-5 py-3 text-[12px] font-body font-medium whitespace-nowrap border-b-2 transition-colors duration-fast',
                tab === id
                  ? 'border-[var(--tn-fg-1)] text-[var(--tn-fg-1)]'
                  : 'border-transparent text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)]'
              )}
              aria-current={tab === id ? 'page' : undefined}
            >
              {label}
            </button>
          ))}
        </nav>
      </div>

      <div className="max-w-4xl mx-auto px-4 md:px-12 py-8">

        {/* ── Tổng quan ── */}
        {tab === 'overview' && (
          <div className="space-y-8">

            {/* Stat cards */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {stats.map(({ label, value }) => (
                <div
                  key={label}
                  className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-5 text-center"
                >
                  <p className="font-display italic text-[32px] text-[var(--tn-fg-1)] leading-none mb-1">
                    {value}
                  </p>
                  <p className="text-[11px] font-body text-[var(--tn-fg-3)] uppercase tracking-[0.12em]">
                    {label}
                  </p>
                </div>
              ))}
            </div>

            {/* Tier card */}
            <div className="bg-[var(--tn-fg-1)] text-white p-8">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <p className="text-eyebrow text-white/50 mb-2">HẠNG THÀNH VIÊN</p>
                  <h2 className="font-display italic text-[32px] leading-tight">
                    {getTierLabel(user.tier)}
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-[11px] text-white/50 font-body uppercase tracking-[0.1em] mb-1">Điểm tích luỹ</p>
                  <p className="font-display italic text-[28px]">
                    {user.points.toLocaleString('vi-VN')}
                  </p>
                </div>
              </div>

              {progress.nextLabel && (
                <>
                  <div className="h-[2px] bg-white/20 rounded-full mb-3 overflow-hidden">
                    <div
                      className="h-full bg-white rounded-full transition-all duration-slow"
                      style={{ width: `${progress.pct}%` }}
                    />
                  </div>
                  <p className="text-[12px] text-white/60 font-body">
                    Cần thêm{' '}
                    <span className="text-white font-medium">
                      {progress.remaining.toLocaleString('vi-VN')} điểm
                    </span>
                    {' '}để lên hạng {progress.nextLabel}
                  </p>
                </>
              )}
              {!progress.nextLabel && (
                <p className="text-[12px] text-white/60 font-body">
                  ✦ Bạn đang ở hạng cao nhất
                </p>
              )}
            </div>

            {/* Recent orders */}
            <div>
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)]">
                  Đơn hàng gần đây
                </h2>
                <button
                  onClick={() => setTab('orders')}
                  className="text-[12px] font-body text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)] underline transition-colors"
                >
                  Xem tất cả →
                </button>
              </div>
              <div className="space-y-3">
                {MOCK_ORDERS.map((order) => (
                  <div
                    key={order.id}
                    className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-5
                               flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="font-body text-[13px] font-medium text-[var(--tn-fg-1)]">
                        #{order.id}
                      </p>
                      <p className="text-[11px] text-[var(--tn-fg-3)] font-body mt-0.5">
                        {order.date} · {order.items} sản phẩm
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-body text-[13px] font-semibold text-[var(--tn-fg-1)]">
                        {formatVND(order.total)}
                      </p>
                      <p className={cn('text-[11px] font-body mt-0.5', STATUS_COLOR[order.status] ?? 'text-[var(--tn-fg-3)]')}>
                        {order.status}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setTab('orders')}>
                      Chi tiết
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── Đơn hàng ── */}
        {tab === 'orders' && (
          <div>
            <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)] mb-6">
              Lịch sử đơn hàng ({MOCK_ORDERS.length})
            </h2>
            <div className="space-y-3">
              {MOCK_ORDERS.map((order) => (
                <div
                  key={order.id}
                  className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-6"
                >
                  <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                      <p className="font-body text-[14px] font-semibold text-[var(--tn-fg-1)]">
                        #{order.id}
                      </p>
                      <p className="text-[12px] text-[var(--tn-fg-3)] font-body mt-1">
                        Đặt ngày {order.date}
                      </p>
                    </div>
                    <span className={cn('text-[12px] font-body font-medium', STATUS_COLOR[order.status] ?? 'text-[var(--tn-fg-3)]')}>
                      {order.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] text-[var(--tn-fg-2)] font-body">
                      {order.items} sản phẩm
                    </p>
                    <div className="flex items-center gap-4">
                      <p className="font-body text-[14px] font-semibold text-[var(--tn-fg-1)]">
                        {formatVND(order.total)}
                      </p>
                      <Button variant="outline" size="sm">Mua lại</Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Địa chỉ ── */}
        {tab === 'addresses' && (
          <div>
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)]">
                Sổ địa chỉ
              </h2>
              <Button variant="outline" size="sm">+ Thêm địa chỉ</Button>
            </div>

            <div className="space-y-4">
              {user.addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-6"
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <p className="font-body text-[14px] font-semibold text-[var(--tn-fg-1)]">
                          {addr.name}
                        </p>
                        {addr.isDefault && (
                          <span className="px-2 py-0.5 text-[10px] font-body font-medium
                                           bg-[var(--tn-accent-soft)] text-[var(--tn-fg-1)]
                                           border border-[var(--tn-border)] rounded-button uppercase tracking-[0.1em]">
                            Mặc định
                          </span>
                        )}
                      </div>
                      <p className="text-[13px] text-[var(--tn-fg-2)] font-body">
                        {addr.phone}
                      </p>
                      <p className="text-[13px] text-[var(--tn-fg-2)] font-body mt-1">
                        {addr.street}, {addr.ward}, {addr.district}, {addr.province}
                      </p>
                    </div>
                    <div className="flex gap-2 flex-shrink-0">
                      <Button variant="ghost" size="sm">Sửa</Button>
                      {!addr.isDefault && <Button variant="ghost" size="sm">Xoá</Button>}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Voucher ── */}
        {tab === 'vouchers' && (
          <div>
            <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)] mb-6">
              Voucher của bạn ({vouchers.filter((v) => v.isActive).length})
            </h2>
            <div className="space-y-4">
              {vouchers.filter((v) => v.isActive).map((v) => {
                const used  = v.maxUses ? Math.round((v.usedCount / v.maxUses) * 100) : 0;
                const expiry = new Date(v.expiresAt);
                const expired = expiry < new Date();
                return (
                  <div
                    key={v.id}
                    className={cn(
                      'bg-[var(--tn-bg-surface)] border p-6 flex items-center justify-between gap-4',
                      expired ? 'border-[var(--tn-border)] opacity-50' : 'border-[var(--tn-border)]'
                    )}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2 flex-wrap">
                        <span className="font-body text-[13px] font-bold tracking-[0.06em] text-[var(--tn-fg-1)]">
                          {v.code}
                        </span>
                        <span className="font-display italic text-[18px] text-[var(--tn-fg-1)]">
                          {v.discountType === 'percentage' ? `-${v.discount}%` : 'Miễn phí ship'}
                        </span>
                      </div>
                      <p className="text-[12px] text-[var(--tn-fg-2)] font-body">{v.description}</p>
                      {v.minPurchase && (
                        <p className="text-[11px] text-[var(--tn-fg-3)] font-body mt-1">
                          Đơn tối thiểu {formatVND(v.minPurchase)}
                        </p>
                      )}
                      {v.maxUses && (
                        <div className="mt-3">
                          <div className="h-[2px] bg-[var(--tn-border)] rounded-full overflow-hidden">
                            <div
                              className="h-full bg-[var(--tn-accent)] rounded-full"
                              style={{ width: `${used}%` }}
                            />
                          </div>
                          <p className="text-[10px] text-[var(--tn-fg-3)] font-body mt-1">
                            Đã dùng {v.usedCount}/{v.maxUses}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className={cn(
                        'text-[11px] font-body mb-3',
                        expired ? 'text-[var(--tn-danger)]' : 'text-[var(--tn-fg-3)]'
                      )}>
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

        {/* ── Thông tin cá nhân ── */}
        {tab === 'profile' && (
          <div className="max-w-md">
            <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)] mb-6">
              Thông tin cá nhân
            </h2>
            <form
              onSubmit={(e) => e.preventDefault()}
              className="space-y-4"
            >
              <Input label="Họ và tên" defaultValue={user.name} />
              <Input label="Email" type="email" defaultValue={user.email} />
              <Input label="Số điện thoại" type="tel" defaultValue={user.phone ?? ''} />
              <div>
                <p className="text-[13px] font-medium text-[var(--tn-fg-1)] mb-2 font-body">
                  Ngày sinh
                </p>
                <input
                  type="date"
                  className="w-full font-body text-[14px] text-[var(--tn-fg-1)]
                             px-[14px] py-[13px] bg-[var(--tn-bg-surface)]
                             border border-[var(--tn-border-strong)] rounded-button
                             outline-none focus:border-[var(--tn-fg-1)] transition-colors cursor-pointer"
                />
              </div>

              <div className="pt-2 flex gap-3">
                <Button type="submit" variant="primary" size="md">
                  Lưu thay đổi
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
                  Đăng xuất
                </Button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
