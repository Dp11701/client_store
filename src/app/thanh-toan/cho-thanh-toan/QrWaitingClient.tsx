'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { getOrderStatus, type OrderStatusResponse } from '@/lib/api';
import { clearPendingOrderCache } from '@/lib/pending-order';
import { formatVND } from '@/lib/utils';
import { useCartStore } from '@/store/cart';
import { useAuthStore } from '@/store/auth';
import Button from '@/components/ui/Button';

const BANK_CODE    = process.env.NEXT_PUBLIC_BANK_CODE         ?? 'MB';
const ACCOUNT_NO   = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NO   ?? '0123456789';
const ACCOUNT_NAME = process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME ?? 'THIEN NGA STORE';
const POLL_MS      = 3_000;

function buildQrUrl(amount: number, addInfo: string) {
  const params = new URLSearchParams({
    amount:      String(amount),
    addInfo,
    accountName: ACCOUNT_NAME,
  });
  return `https://img.vietqr.io/image/${BANK_CODE}-${ACCOUNT_NO}-compact2.png?${params}`;
}

export default function QrWaitingClient() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const orderCode    = searchParams.get('code');
  const clearCart    = useCartStore((s) => s.clearCart);
  const refreshProfile = useAuthStore((s) => s.refreshProfile);

  const [order,   setOrder]   = useState<OrderStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState(false);
  const intervalRef           = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!orderCode) {
      router.replace('/');
      return;
    }

    const code = parseInt(orderCode, 10);
    let checking = false;
    let done = false;

    async function checkStatus() {
      if (checking || done) return;
      checking = true;
      try {
        const data = await getOrderStatus(code);
        if (!data) {
          // Mất mạng một nhịp (ví dụ vừa quay lại từ app ngân hàng) không phải là lỗi đơn hàng:
          // chỉ báo lỗi khi chưa từng tải được đơn.
          setOrder((prev) => {
            if (!prev) setError(true);
            return prev;
          });
          setLoading(false);
          return;
        }
        setError(false);
        setOrder(data);
        setLoading(false);

        if (data.paymentStatus === 'paid') {
          done = true;
          if (intervalRef.current) clearInterval(intervalRef.current);
          clearPendingOrderCache();
          clearCart();
          void refreshProfile();
          router.push(`/thanh-toan/thanh-cong?code=${orderCode}`);
        }
      } finally {
        checking = false;
      }
    }

    checkStatus();
    intervalRef.current = setInterval(checkStatus, POLL_MS);

    // Điện thoại tạm dừng trang khi khách chuyển sang app ngân hàng. Lúc khách quay lại,
    // hỏi trạng thái ngay thay vì chờ nhịp kế tiếp.
    const onReturn = () => {
      if (document.visibilityState === 'visible') void checkStatus();
    };
    document.addEventListener('visibilitychange', onReturn);
    window.addEventListener('pageshow', onReturn);
    window.addEventListener('focus', onReturn);
    window.addEventListener('online', onReturn);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
      document.removeEventListener('visibilitychange', onReturn);
      window.removeEventListener('pageshow', onReturn);
      window.removeEventListener('focus', onReturn);
      window.removeEventListener('online', onReturn);
    };
  }, [orderCode, router]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-[15px] text-[var(--tn-fg-3)] font-body">Đang tải đơn hàng…</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-20 gap-4">
        <p className="text-[15px] text-[var(--tn-fg-2)] font-body">Không tìm thấy đơn hàng.</p>
        <Button variant="outline" size="md" onClick={() => router.push('/')}>
          Về trang chủ
        </Button>
      </div>
    );
  }

  const qrUrl = buildQrUrl(order.total, order.transferContent);

  return (
    <div className="max-w-lg mx-auto px-4 py-12 pb-24 md:pb-12">

      {/* Header */}
      <div className="text-center mb-8">
        <h1 className="font-display font-medium text-[36px] md:text-[48px] leading-[1.12] text-[var(--tn-fg-1)] mb-3">
          Quét mã <em className="text-[var(--tn-fg-2)]">để thanh toán</em>
        </h1>
        <p className="text-[14px] text-[var(--tn-fg-2)] font-body">
          Mã đơn hàng:{' '}
          <span className="font-mono text-[13px] text-[var(--tn-fg-1)]">
            TNG-{String(order.orderCode).slice(-6)}
          </span>
        </p>
      </div>

      {/* QR */}
      <div className="flex justify-center mb-6">
        <div className="border border-[var(--tn-border)] p-3 bg-white inline-block">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={qrUrl}
            alt="VietQR thanh toán"
            width={260}
            height={300}
            className="block"
          />
        </div>
      </div>

      {/* Transfer info */}
      <div className="bg-[var(--tn-bg-surface)] p-5 md:p-6 space-y-3.5 mb-6">
        <Row label="Ngân hàng"       value={BANK_CODE} />
        <Row label="Số tài khoản"    value={ACCOUNT_NO} copyable />
        <Row label="Tên tài khoản"   value={ACCOUNT_NAME} />
        <Row label="Số tiền"         value={formatVND(order.total)} highlight />
        <Row label="Nội dung CK"     value={order.transferContent} copyable highlight />
      </div>

      {/* Status indicator */}
      <div className="flex items-center justify-center gap-2 mb-6">
        <span className="w-2 h-2 rounded-full bg-[var(--tn-fg-1)] motion-safe:animate-pulse" aria-hidden />
        <p className="text-[13px] text-[var(--tn-fg-2)] font-body">
          Đang chờ xác nhận thanh toán…
        </p>
      </div>

      <p className="text-[12px] text-[var(--tn-fg-3)] font-body text-center leading-relaxed mb-8">
        Sau khi bạn chuyển khoản, ngân hàng có thể mất một đến hai phút để báo về.
        <br />
        Trang này tự cập nhật, bạn không cần tải lại. Hãy ghi đúng nội dung chuyển khoản.
      </p>

      <div className="text-center">
        <Link
          href="/"
          className="text-[13px] font-body text-[var(--tn-fg-3)] underline hover:text-[var(--tn-fg-1)]"
        >
          Tiếp tục mua sắm trong khi chờ xác nhận
        </Link>
      </div>
    </div>
  );
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function Row({
  label, value, copyable = false, highlight = false,
}: {
  label: string; value: string; copyable?: boolean; highlight?: boolean;
}) {
  const [copied, setCopied] = useState(false);

  function copy() {
    navigator.clipboard.writeText(value).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1_500);
    });
  }

  return (
    <div className="flex items-center justify-between gap-4">
      <span className="text-[13px] text-[var(--tn-fg-2)] font-body flex-shrink-0">{label}</span>
      <div className="flex items-center gap-2 min-w-0">
        <span className={`text-[13px] truncate text-[var(--tn-fg-1)] ${highlight ? 'font-mono font-medium' : 'font-body'}`}>
          {value}
        </span>
        {copyable && (
          <button
            type="button"
            onClick={copy}
            className="text-[11px] font-body text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)] flex-shrink-0 border border-[var(--tn-border-strong)] rounded-pill px-2.5 py-0.5 transition-colors"
          >
            {copied ? 'Đã chép' : 'Chép'}
          </button>
        )}
      </div>
    </div>
  );
}
