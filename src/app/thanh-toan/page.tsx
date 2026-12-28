'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { useCartStore } from '@/store/cart';
import { useCartHydrated } from '@/hooks/useCartHydrated';
import { formatVND, cn } from '@/lib/utils';
import { createOrder, getOrderStatus, type CreateOrderPayload } from '@/lib/api';
import {
  clearPendingOrderCache,
  getPendingOrderCache,
  isPendingOrderFresh,
  setPendingOrderCache,
} from '@/lib/pending-order';
import { waitGuestSession } from '@/lib/wait-guest-session';
import { useAuthStore } from '@/store/auth';
import { resolveProductImageUrl } from '@/lib/product';

// ── Constants ─────────────────────────────────────────────────────────────────
const FREE_SHIP_THRESHOLD = 1_500_000;
const SHIP_FEE            = 30_000;
const COD_SURCHARGE       = 30_000;
const VAT_RATE            = 0.1;

const SHIPPING_OPTIONS = [
  { id: 'express',  label: 'Giao nhanh',      sub: '1–2 ngày làm việc',  price: 30_000  },
  { id: 'standard', label: 'Giao tiêu chuẩn', sub: '3–5 ngày làm việc',  price: 0       },
  { id: 'pickup',   label: 'Nhận tại showroom',sub: 'Hà Nội · Miễn phí', price: 0       },
] as const;
type ShippingId = (typeof SHIPPING_OPTIONS)[number]['id'];

const PAYMENT_OPTIONS = [
  { id: 'vietqr', label: 'Chuyển khoản VietQR', sub: 'QR code · Tất cả ngân hàng · Xác nhận tự động' },
  { id: 'cod',    label: 'Thanh toán khi nhận hàng (COD)', sub: 'Trả tiền mặt khi nhận hàng' },
] as const;
type PaymentId = (typeof PAYMENT_OPTIONS)[number]['id'];

// ── VN administrative divisions (public API) ─────────────────────────────────
type VNProvince = { code: number; name: string };
type VNDistrict = { code: number; name: string };
type VNWard = { code: number; name: string };

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

// ── Step indicator ─────────────────────────────────────────────────────────────
function StepIndicator({ current }: Readonly<{ current: 1 | 2 | 3 }>) {
  const steps = ['Giỏ hàng', 'Thông tin', 'Xác nhận'];
  return (
    <div className="flex items-center gap-0 mb-10">
      {steps.map((label, i) => {
        const idx = i + 1;
        const done = idx < current;
        const active = idx === current;
        return (
          <React.Fragment key={label}>
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold font-body transition-colors',
                  done   && 'bg-[var(--tn-success)] text-white',
                  active && 'bg-[var(--tn-fg-1)] text-white',
                  !done && !active && 'border border-[var(--tn-border-strong)] text-[var(--tn-fg-3)]'
                )}
              >
                {done ? (
                  <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                ) : idx}
              </span>
              <span className={cn(
                'text-[12px] font-body hidden sm:block',
                active ? 'font-medium text-[var(--tn-fg-1)]' : 'text-[var(--tn-fg-3)]'
              )}>
                {done
                  ? <Link href={idx === 1 ? '/gio-hang' : '#'} className="hover:text-[var(--tn-fg-1)]">{label}</Link>
                  : label
                }
              </span>
            </div>
            {i < steps.length - 1 && (
              <div className={cn(
                'flex-1 h-px mx-3 transition-colors',
                done ? 'bg-[var(--tn-success)]' : 'bg-[var(--tn-border)]'
              )} />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}

// ── Main component ─────────────────────────────────────────────────────────────
export default function CheckoutPage() {
  const router  = useRouter();
  const cart    = useCartStore();
  const cartHydrated = useCartHydrated();
  const authUser = useAuthStore((s) => s.user);
  const sessionReady = useAuthStore((s) => s.sessionReady);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);
  const items   = cart.items;

  const [shippingMethod, setShippingMethod] = useState<ShippingId>('express');
  const [paymentMethod,  setPaymentMethod]  = useState<PaymentId>('vietqr');
  const [placing,    setPlacing]    = useState(false);
  const [done,       setDone]       = useState(false);
  const [orderError,     setOrderError]     = useState<string | null>(null);
  const [voucherInput,   setVoucherInput]   = useState('');
  const [voucherApplying,setVoucherApplying]= useState(false);
  const [voucherError,   setVoucherError]   = useState<string | null>(null);
  const submitLockRef = useRef(false);

  // Form state
  const [form, setForm] = useState({
    name: '', phone: '', email: '',
    province: '', district: '', ward: '', address: '',
    note: '',
  });

  useEffect(() => {
    if (!sessionReady || !authUser?.profileCompleted) return;
    const addr = authUser.shippingAddress;
    setForm((f) => ({
      ...f,
      name: authUser.name || f.name,
      phone: authUser.phone || f.phone,
      email: authUser.email || f.email,
      province: addr?.province || f.province,
      district: addr?.district || f.district,
      ward: addr?.ward || f.ward,
      address: addr?.address || f.address,
    }));
  }, [sessionReady, authUser]);

  const selectedShipping = SHIPPING_OPTIONS.find((o) => o.id === shippingMethod)!;

  // Derived totals
  const orderSummary  = cart.getOrderSummary();
  const subtotal      = orderSummary.subtotal;
  const isFreeShip    = orderSummary.freeShipping;
  const isPickup      = shippingMethod === 'pickup';
  const baseShipping  = isPickup || isFreeShip ? 0 : (selectedShipping.price || SHIP_FEE);
  const shippingCost  = paymentMethod === 'vietqr' ? 0 : baseShipping;
  const codFee        = paymentMethod === 'cod' ? COD_SURCHARGE : 0;
  const taxAmount     = Math.round((subtotal - orderSummary.voucherDiscount) * VAT_RATE);
  const total         = Math.max(
    0,
    subtotal - orderSummary.voucherDiscount + shippingCost + codFee + taxAmount
  );

  // Address (VN provinces API)
  const [provinceCode, setProvinceCode] = useState<number | ''>('');
  const [districtCode, setDistrictCode] = useState<number | ''>('');
  const [wardCode, setWardCode] = useState<number | ''>('');
  const [provinces, setProvinces] = useState<VNProvince[]>([]);
  const [districts, setDistricts] = useState<VNDistrict[]>([]);
  const [wards, setWards] = useState<VNWard[]>([]);
  const [addrLoading, setAddrLoading] = useState({
    provinces: false,
    districts: false,
    wards: false,
  });
  const [addrError, setAddrError] = useState<string>('');

  const provinceName = useMemo(
    () => (provinceCode ? provinces.find((p) => p.code === provinceCode)?.name ?? '' : ''),
    [provinceCode, provinces]
  );
  const districtName = useMemo(
    () => (districtCode ? districts.find((d) => d.code === districtCode)?.name ?? '' : ''),
    [districtCode, districts]
  );
  const wardName = useMemo(
    () => (wardCode ? wards.find((w) => w.code === wardCode)?.name ?? '' : ''),
    [wardCode, wards]
  );

  // Reset address when pickup is chosen
  useEffect(() => {
    if (!isPickup) return;
    setProvinceCode('');
    setDistrictCode('');
    setWardCode('');
    setDistricts([]);
    setWards([]);
    setForm((prev) => ({ ...prev, province: '', district: '', ward: '', address: '' }));
  }, [isPickup]);

  // Load provinces once
  useEffect(() => {
    let cancelled = false;
    setAddrLoading((s) => ({ ...s, provinces: true }));
    setAddrError('');
    fetchJson<VNProvince[]>('https://provinces.open-api.vn/api/p/')
      .then((list) => {
        if (cancelled) return;
        setProvinces(list.sort((a, b) => a.name.localeCompare(b.name, 'vi')));
      })
      .catch(() => {
        if (cancelled) return;
        setAddrError('Không tải được danh sách Tỉnh/Thành. Vui lòng thử lại.');
      })
      .finally(() => {
        if (cancelled) return;
        setAddrLoading((s) => ({ ...s, provinces: false }));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load districts when province changes
  useEffect(() => {
    let cancelled = false;
    if (!provinceCode) {
      setDistrictCode('');
      setWardCode('');
      setDistricts([]);
      setWards([]);
      setForm((prev) => ({ ...prev, province: '', district: '', ward: '' }));
      return;
    }

    setDistrictCode('');
    setWardCode('');
    setWards([]);
    setForm((prev) => ({ ...prev, province: provinceName, district: '', ward: '' }));

    setAddrLoading((s) => ({ ...s, districts: true }));
    setAddrError('');
    fetchJson<{ districts: VNDistrict[] }>(
      `https://provinces.open-api.vn/api/p/${provinceCode}?depth=2`
    )
      .then((data) => {
        if (cancelled) return;
        setDistricts((data?.districts ?? []).sort((a, b) => a.name.localeCompare(b.name, 'vi')));
      })
      .catch(() => {
        if (cancelled) return;
        setAddrError('Không tải được danh sách Quận/Huyện. Vui lòng thử lại.');
      })
      .finally(() => {
        if (cancelled) return;
        setAddrLoading((s) => ({ ...s, districts: false }));
      });
    return () => {
      cancelled = true;
    };
  }, [provinceCode, provinceName]);

  // Load wards when district changes
  useEffect(() => {
    let cancelled = false;
    if (!districtCode) {
      setWardCode('');
      setWards([]);
      setForm((prev) => ({ ...prev, district: '', ward: '' }));
      return;
    }

    setWardCode('');
    setForm((prev) => ({ ...prev, district: districtName, ward: '' }));

    setAddrLoading((s) => ({ ...s, wards: true }));
    setAddrError('');
    fetchJson<{ wards: VNWard[] }>(`https://provinces.open-api.vn/api/d/${districtCode}?depth=2`)
      .then((data) => {
        if (cancelled) return;
        setWards((data?.wards ?? []).sort((a, b) => a.name.localeCompare(b.name, 'vi')));
      })
      .catch(() => {
        if (cancelled) return;
        setAddrError('Không tải được danh sách Phường/Xã. Vui lòng thử lại.');
      })
      .finally(() => {
        if (cancelled) return;
        setAddrLoading((s) => ({ ...s, wards: false }));
      });
    return () => {
      cancelled = true;
    };
  }, [districtCode, districtName]);

  // Set ward name when chosen
  useEffect(() => {
    if (!wardCode) return;
    setForm((prev) => ({ ...prev, ward: wardName }));
  }, [wardCode, wardName]);

  if (!cartHydrated) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-20">
        <p className="text-[15px] text-[var(--tn-fg-3)]">Đang tải giỏ hàng…</p>
      </div>
    );
  }

  // Empty cart guard
  if (!done && items.length === 0) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-20">
        <svg className="w-12 h-12 text-[var(--tn-fg-3)] mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1}
            d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
        </svg>
        <h2 className="font-display italic text-[28px] text-[var(--tn-fg-1)] mb-3">Giỏ hàng trống</h2>
        <p className="text-[14px] text-[var(--tn-fg-2)] mb-8">
          Hãy thêm sản phẩm trước khi thanh toán.
        </p>
        <Button variant="primary" size="md" onClick={() => router.push('/')}>
          Tiếp tục mua sắm
        </Button>
      </div>
    );
  }

  // ── Order placed state ──
  if (done) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-20">
        <div className="w-16 h-16 rounded-full bg-[var(--tn-success)] flex items-center justify-center mb-6">
          <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="font-display italic text-[36px] text-[var(--tn-fg-1)] mb-3">Đặt hàng thành công!</h2>
        <p className="text-[14px] text-[var(--tn-fg-2)] mb-2 max-w-sm text-center">
          Cảm ơn bạn đã tin tưởng Thiên Nga Store. Chúng tôi sẽ gửi email xác nhận trong vài phút.
        </p>
        <p className="text-[12px] text-[var(--tn-fg-3)] mb-10">Mã đơn: TNG-{Date.now().toString().slice(-6)}</p>
        <div className="flex gap-3">
          <Button variant="outline" size="md" onClick={() => router.push('/theo-doi-don-hang')}>
            Theo dõi đơn hàng
          </Button>
          <Button variant="primary" size="md" onClick={() => router.push('/')}>
            Tiếp tục mua sắm
          </Button>
        </div>
      </div>
    );
  }

  async function handlePlaceOrder(e: React.SyntheticEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitLockRef.current) return;
    submitLockRef.current = true;

    setPlacing(true);
    setOrderError(null);

    const cartKey = JSON.stringify({
      items: items.map((i) => ({
        id: i.product.id,
        qty: i.quantity,
        color: i.color,
        size: i.size,
        price: i.product.price,
      })),
      shippingMethod,
      shippingCost,
      subtotal,
      voucher: cart.appliedVoucher ?? null,
      voucherDiscount: orderSummary.voucherDiscount,
      taxAmount,
      total,
      paymentMethod,
    });

    const hasSession = await waitGuestSession();
    if (!hasSession) {
      setOrderError('Chưa khởi tạo được phiên khách. Vui lòng tải lại trang và thử lại.');
      setPlacing(false);
      submitLockRef.current = false;
      return;
    }

    // Chỉ tái sử dụng đơn VietQR còn chờ thanh toán — không dùng lại đơn đã paid
    if (paymentMethod === 'vietqr') {
      const cached = getPendingOrderCache();
      if (cached && isPendingOrderFresh(cached) && cached.cartKey === cartKey) {
        const status = await getOrderStatus(cached.orderCode);
        if (status?.paymentStatus === 'pending') {
          setPlacing(false);
          submitLockRef.current = false;
          router.push(`/thanh-toan/cho-thanh-toan?code=${cached.orderCode}`);
          return;
        }
        clearPendingOrderCache();
      }
    }

    const payload: CreateOrderPayload = {
      customer: { name: form.name, phone: form.phone, email: form.email },
      shippingAddress: {
        province: form.province, district: form.district,
        ward: form.ward,         address: form.address,
      },
      items: items.map((item) => ({
        productId: item.product.id,
        title:     item.product.title,
        price:     item.product.price,
        quantity:  item.quantity,
        color:     item.color,
        size:      item.size,
        image:     item.product.image,
      })),
      shippingMethod,
      shippingCost: shippingCost + codFee,
      paymentMethod,
      subtotal,
      taxAmount,
      total,
      note: form.note,
      voucherCode: cart.appliedVoucher ?? undefined,
    };

    const result = await createOrder(payload);

    if (!result.ok) {
      setOrderError(result.error);
      if (result.error.includes('mã giảm giá') || result.error.includes('Mã giảm')) {
        cart.clearVoucher();
      }
      setPlacing(false);
      submitLockRef.current = false;
      return;
    }

    void refreshProfile();

    if (paymentMethod === 'vietqr') {
      setPendingOrderCache({ cartKey, orderCode: result.orderCode, createdAt: Date.now() });
    } else {
      clearPendingOrderCache();
    }

    if (paymentMethod === 'cod') {
      cart.clearCart();
      setPlacing(false);
      submitLockRef.current = false;
      setDone(true);
    } else {
      submitLockRef.current = false;
      router.push(`/thanh-toan/cho-thanh-toan?code=${result.orderCode}`);
    }
  }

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

  function handleInput(field: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
  }

  return (
    <div className="max-w-5xl mx-auto px-4 md:px-6 lg:px-8 py-8 md:py-12 pb-24 md:pb-12">

      {/* Step indicator */}
      <StepIndicator current={2} />

      <h1 className="font-display italic text-[36px] md:text-[44px] text-[var(--tn-fg-1)] leading-tight mb-8">
        Thông tin đặt hàng
      </h1>

      <form onSubmit={handlePlaceOrder}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">

          {/* ── Left: Form ── */}
          <div className="md:col-span-2 space-y-6">

            {/* Contact */}
            <section className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-6">
              <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)] mb-5">
                Thông tin liên hệ
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Họ và tên"
                  value={form.name}
                  onChange={handleInput('name')}
                  placeholder="Nguyễn Thị Lan"
                  required
                  autoComplete="name"
                />
                <Input
                  label="Số điện thoại"
                  type="tel"
                  value={form.phone}
                  onChange={handleInput('phone')}
                  placeholder="0912 345 678"
                  required
                  autoComplete="tel"
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Email"
                    type="email"
                    value={form.email}
                    onChange={handleInput('email')}
                    placeholder="lan@example.com"
                    required
                    autoComplete="email"
                  />
                </div>
              </div>
            </section>

            {/* Shipping address */}
            <section className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-6">
              <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)] mb-5">
                Địa chỉ giao hàng
              </h2>
              {isPickup ? (
                <div className="text-[14px] text-[var(--tn-fg-3)]">
                  Bạn chọn <strong className="text-[var(--tn-fg-1)]">Nhận tại showroom</strong> — không cần nhập địa chỉ giao hàng.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
                    <div>
                      <label className="block text-[13px] font-medium text-[var(--tn-fg-1)] mb-2 font-body">
                        Tỉnh / Thành phố
                      </label>
                      <select
                        value={provinceCode}
                        onChange={(e) =>
                          setProvinceCode(e.target.value ? Number(e.target.value) : '')
                        }
                        required
                        disabled={addrLoading.provinces}
                        className="w-full font-body text-[14px] text-[var(--tn-fg-1)]
                                   px-[14px] py-[13px] bg-[var(--tn-bg-surface)]
                                   border border-[var(--tn-border-strong)] rounded-button
                                   outline-none focus:border-[var(--tn-fg-1)] transition-colors
                                   cursor-pointer disabled:opacity-60"
                      >
                        <option value="">
                          {addrLoading.provinces ? 'Đang tải…' : 'Chọn Tỉnh / Thành phố'}
                        </option>
                        {provinces.map((p) => (
                          <option key={p.code} value={p.code}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[13px] font-medium text-[var(--tn-fg-1)] mb-2 font-body">
                        Quận / Huyện
                      </label>
                      <select
                        value={districtCode}
                        onChange={(e) =>
                          setDistrictCode(e.target.value ? Number(e.target.value) : '')
                        }
                        required
                        disabled={!provinceCode || addrLoading.districts}
                        className="w-full font-body text-[14px] text-[var(--tn-fg-1)]
                                   px-[14px] py-[13px] bg-[var(--tn-bg-surface)]
                                   border border-[var(--tn-border-strong)] rounded-button
                                   outline-none focus:border-[var(--tn-fg-1)] transition-colors
                                   cursor-pointer disabled:opacity-60"
                      >
                        <option value="">
                          {!provinceCode
                            ? 'Chọn Tỉnh/Thành trước'
                            : addrLoading.districts
                              ? 'Đang tải…'
                              : 'Chọn Quận / Huyện'}
                        </option>
                        {districts.map((d) => (
                          <option key={d.code} value={d.code}>
                            {d.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-[13px] font-medium text-[var(--tn-fg-1)] mb-2 font-body">
                        Phường / Xã
                      </label>
                      <select
                        value={wardCode}
                        onChange={(e) => setWardCode(e.target.value ? Number(e.target.value) : '')}
                        required
                        disabled={!districtCode || addrLoading.wards}
                        className="w-full font-body text-[14px] text-[var(--tn-fg-1)]
                                   px-[14px] py-[13px] bg-[var(--tn-bg-surface)]
                                   border border-[var(--tn-border-strong)] rounded-button
                                   outline-none focus:border-[var(--tn-fg-1)] transition-colors
                                   cursor-pointer disabled:opacity-60"
                      >
                        <option value="">
                          {!districtCode
                            ? 'Chọn Quận/Huyện trước'
                            : addrLoading.wards
                              ? 'Đang tải…'
                              : 'Chọn Phường / Xã'}
                        </option>
                        {wards.map((w) => (
                          <option key={w.code} value={w.code}>
                            {w.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {addrError ? (
                    <p className="text-[12px] text-red-700 mb-4">{addrError}</p>
                  ) : null}
                </>
              )}
              <Input
                label="Địa chỉ cụ thể"
                value={form.address}
                onChange={handleInput('address')}
                placeholder="Số nhà, tên đường, toà nhà…"
                required={!isPickup}
                disabled={isPickup}
                autoComplete="street-address"
              />
              <div className="mt-4">
                <label
                  htmlFor="order-note"
                  className="block text-[13px] font-medium text-[var(--tn-fg-1)] mb-2 font-body"
                >
                  Ghi chú đơn hàng (tuỳ chọn)
                </label>
                <textarea
                  id="order-note"
                  value={form.note}
                  onChange={handleInput('note')}
                  placeholder="Ví dụ: giao giờ hành chính, gọi trước khi giao…"
                  rows={2}
                  className="w-full font-body text-[14px] text-[var(--tn-fg-1)]
                             px-[14px] py-[13px] bg-[var(--tn-bg-surface)]
                             border border-[var(--tn-border-strong)] rounded-button
                             placeholder:text-[var(--tn-fg-3)]
                             outline-none focus:border-[var(--tn-fg-1)] transition-colors resize-none"
                />
              </div>
            </section>

            {/* Shipping method */}
            <section className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-6">
              <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)] mb-5">
                Phương thức vận chuyển
              </h2>
              <div className="space-y-3">
                {SHIPPING_OPTIONS.map((opt) => (
                  <label
                    key={opt.id}
                    className={cn(
                      'flex items-center justify-between p-4 border cursor-pointer transition-colors',
                      shippingMethod === opt.id
                        ? 'border-[var(--tn-fg-1)] bg-[var(--tn-accent-soft)]'
                        : 'border-[var(--tn-border)] hover:border-[var(--tn-border-strong)]'
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="shipping"
                        value={opt.id}
                        checked={shippingMethod === opt.id}
                        onChange={() => setShippingMethod(opt.id)}
                        className="accent-[var(--tn-fg-1)]"
                      />
                      <div>
                        <p className="text-[14px] font-medium text-[var(--tn-fg-1)] font-body">{opt.label}</p>
                        <p className="text-[12px] text-[var(--tn-fg-3)] font-body">{opt.sub}</p>
                      </div>
                    </div>
                    <span className="text-[13px] font-semibold text-[var(--tn-fg-1)] font-body">
                      {(opt.price === 0 || isFreeShip)
                        ? <span className="text-[var(--tn-success)]">Miễn phí</span>
                        : formatVND(opt.price)
                      }
                    </span>
                  </label>
                ))}
              </div>
            </section>

            {/* Payment method */}
            <section className="bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-6">
              <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)] mb-5">
                Phương thức thanh toán
              </h2>
              <div className="space-y-3">
                {PAYMENT_OPTIONS.map((opt) => (
                  <label
                    key={opt.id}
                    className={cn(
                      'flex items-center gap-3 p-4 border cursor-pointer transition-colors',
                      paymentMethod === opt.id
                        ? 'border-[var(--tn-fg-1)] bg-[var(--tn-accent-soft)]'
                        : 'border-[var(--tn-border)] hover:border-[var(--tn-border-strong)]'
                    )}
                  >
                    <input
                      type="radio"
                      name="payment"
                      value={opt.id}
                      checked={paymentMethod === opt.id}
                      onChange={() => setPaymentMethod(opt.id)}
                      className="accent-[var(--tn-fg-1)] mt-0.5 flex-shrink-0"
                    />
                    <div>
                      <p className="text-[14px] font-medium font-body text-[var(--tn-fg-1)]">{opt.label}</p>
                      <p className="text-[12px] font-body text-[var(--tn-fg-3)]">{opt.sub}</p>
                    </div>
                  </label>
                ))}
              </div>
            </section>
          </div>

          {/* ── Right: Order summary ── */}
          <div>
            <div className="sticky top-24 bg-[var(--tn-bg-surface)] border border-[var(--tn-border)] p-6">
              <h2 className="font-body text-[13px] font-semibold uppercase tracking-[0.14em] text-[var(--tn-fg-2)] mb-5">
                Đơn hàng ({items.length} sản phẩm)
              </h2>

              {/* Items */}
              <div className="space-y-4 mb-6 pb-6 border-b border-[var(--tn-border)]">
                {items.map((item) => (
                  <div key={item.id} className="flex gap-3">
                    <div className="relative w-14 h-18 flex-shrink-0 bg-[var(--tn-accent-soft)] overflow-hidden">
                      <Image
                        src={resolveProductImageUrl(item.product.image)}
                        alt={item.product.title}
                        fill
                        sizes="56px"
                        className="object-cover"
                      />
                      {/* Qty badge */}
                      <span
                        className="absolute -top-1.5 -right-1.5
                                   w-5 h-5 rounded-full bg-[var(--tn-fg-1)] text-white
                                   text-[10px] font-medium flex items-center justify-center font-body"
                      >
                        {item.quantity}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[13px] font-medium text-[var(--tn-fg-1)] leading-snug font-body line-clamp-2">
                        {item.product.title}
                      </p>
                      <p className="text-[11px] text-[var(--tn-fg-3)] font-body mt-0.5">
                        {item.color} · {item.size}
                      </p>
                    </div>
                    <span className="text-[13px] font-semibold text-[var(--tn-fg-1)] font-body flex-shrink-0">
                      {formatVND(item.product.price * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Voucher */}
              <div className="mb-6 pb-6 border-b border-[var(--tn-border)]">
                {cart.appliedVoucher ? (
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[12px] font-body font-semibold text-[var(--tn-success)]">
                        {cart.appliedVoucher}
                      </p>
                      <p className="text-[11px] font-body text-[var(--tn-fg-3)]">Mã giảm giá đã áp dụng</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => cart.clearVoucher()}
                      className="text-[11px] font-body text-[var(--tn-fg-3)] hover:text-red-500 underline transition-colors"
                    >
                      Xoá
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={voucherInput}
                        onChange={(e) => { setVoucherInput(e.target.value.toUpperCase()); setVoucherError(null); }}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleApplyVoucher())}
                        placeholder="Mã giảm giá"
                        className="flex-1 font-body text-[13px] text-[var(--tn-fg-1)]
                                   px-3 py-2 bg-[var(--tn-bg-surface)]
                                   border border-[var(--tn-border-strong)]
                                   outline-none focus:border-[var(--tn-fg-1)] transition-colors"
                      />
                      <button
                        type="button"
                        disabled={!sessionReady || !voucherInput.trim() || voucherApplying}
                        onClick={handleApplyVoucher}
                        className="px-4 py-2 text-[12px] font-body font-medium
                                   border border-[var(--tn-border-strong)] text-[var(--tn-fg-1)]
                                   hover:bg-[var(--tn-accent-soft)] transition-colors
                                   disabled:opacity-40 disabled:cursor-not-allowed"
                      >
                        {voucherApplying ? '…' : 'Áp dụng'}
                      </button>
                    </div>
                    {voucherError && (
                      <p className="text-[11px] text-red-500 mt-1.5 font-body">{voucherError}</p>
                    )}
                  </>
                )}
              </div>

              {/* Price breakdown */}
              <div className="space-y-3 mb-6 pb-6 border-b border-[var(--tn-border)]">
                <div className="flex justify-between text-[13px] font-body">
                  <span className="text-[var(--tn-fg-2)]">Tạm tính</span>
                  <span className="text-[var(--tn-fg-1)]">{formatVND(subtotal)}</span>
                </div>
                {orderSummary.voucherDiscount > 0 && (
                  <div className="flex justify-between text-[13px] font-body">
                    <span className="text-[var(--tn-success)]">Giảm giá</span>
                    <span className="text-[var(--tn-success)]">−{formatVND(orderSummary.voucherDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[13px] font-body">
                  <span className="text-[var(--tn-fg-2)]">Vận chuyển</span>
                  {shippingCost === 0
                    ? <span className="text-[var(--tn-success)] font-medium">Miễn phí</span>
                    : <span className="text-[var(--tn-fg-1)]">{formatVND(shippingCost)}</span>
                  }
                </div>
                {codFee > 0 && (
                  <div className="flex justify-between text-[13px] font-body">
                    <span className="text-[var(--tn-fg-2)]">Phí thu hộ COD</span>
                    <span className="text-[var(--tn-fg-1)]">{formatVND(codFee)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[13px] font-body">
                  <span className="text-[var(--tn-fg-2)]">Thuế VAT (10%)</span>
                  <span className="text-[var(--tn-fg-1)]">{formatVND(taxAmount)}</span>
                </div>
              </div>

              {/* Total */}
              <div className="flex justify-between items-baseline mb-6">
                <span className="font-body text-[13px] font-semibold text-[var(--tn-fg-1)] uppercase tracking-[0.06em]">
                  Tổng cộng
                </span>
                <span className="font-display italic text-[24px] text-[var(--tn-fg-1)]">
                  {formatVND(total)}
                </span>
              </div>

              {/* CTA */}
              {orderError && (
                <p className="text-[12px] text-red-500 font-body mb-3 text-center">{orderError}</p>
              )}
              <Button
                type="submit"
                variant="primary"
                size="md"
                fullWidth
                disabled={placing}
                className={placing ? 'opacity-70 cursor-wait' : ''}
              >
                {placing ? 'Đang xử lý…' : paymentMethod === 'vietqr' ? 'Tiếp tục thanh toán' : 'Đặt hàng ngay'}
              </Button>

              <p className="text-[11px] text-[var(--tn-fg-3)] mt-4 text-center leading-relaxed font-body">
                Bằng cách đặt hàng, bạn đồng ý với{' '}
                <Link href="/dieu-khoan" className="underline hover:text-[var(--tn-fg-1)]">
                  điều khoản dịch vụ
                </Link>{' '}
                và{' '}
                <Link href="/bao-mat" className="underline hover:text-[var(--tn-fg-1)]">
                  chính sách bảo mật
                </Link>{' '}
                của Thiên Nga Store.
              </p>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
