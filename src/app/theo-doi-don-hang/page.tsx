'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useAuthStore } from '@/store/auth';
import { fetchMyOrders, type MyOrderSummary } from '@/lib/api';
import { formatOrderStatus, orderStatusColor } from '@/lib/order-status';
import { formatVND, cn } from '@/lib/utils';
import { buttonVariants } from '@/components/ui/Button';

function OrderRow({ order }: Readonly<{ order: MyOrderSummary }>) {
  const status = formatOrderStatus(order.orderStatus, order.paymentStatus);
  const date = order.createdAt
    ? new Date(order.createdAt).toLocaleDateString('vi-VN')
    : 'Chưa rõ';

  return (
    <article className="bg-[var(--tn-bg-surface)] p-5 md:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <p className="font-mono text-[13px] text-[var(--tn-fg-1)]">
            #{order.orderCode}
          </p>
          <p className="text-[12px] text-[var(--tn-fg-3)] mt-1">
            Đặt ngày {date}, {order.items.length} sản phẩm
          </p>
        </div>
        <span className={cn('text-[12px] font-medium', orderStatusColor(status))}>
          {status}
        </span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-1">
        {order.items.slice(0, 4).map((item, i) => (
          <div key={`${item.title}-${i}`} className="relative w-14 h-[4.5rem] flex-shrink-0 bg-[var(--tn-accent-soft)]">
            {item.image ? (
              <Image src={item.image} alt={item.title} fill sizes="56px" className="object-cover" />
            ) : null}
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-[var(--tn-border)]">
        <p className="font-mono text-[14px] text-[var(--tn-fg-1)]">{formatVND(order.total)}</p>
        <div className="flex gap-2">
          {order.paymentStatus === 'pending' && order.paymentMethod === 'vietqr' && (
            <Link
              href={`/thanh-toan/cho-thanh-toan?code=${order.orderCode}`}
              className={buttonVariants({ variant: 'outline', size: 'sm' })}
            >
              Thanh toán
            </Link>
          )}
          <Link href="/tai-khoan" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
            Chi tiết
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function OrderTrackingPage() {
  const sessionReady = useAuthStore((s) => s.sessionReady);
  const user = useAuthStore((s) => s.user);
  const [orders, setOrders] = useState<MyOrderSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!sessionReady) return;
    fetchMyOrders()
      .then(setOrders)
      .finally(() => setLoading(false));
  }, [sessionReady]);

  return (
    <div className="bg-[var(--tn-bg-page)] min-h-[60vh] pb-20 md:pb-12">
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 pt-10 md:pt-14">
        <h1 className="font-display font-medium text-[40px] md:text-[56px] leading-[1.1] text-[var(--tn-fg-1)]">
          Theo dõi <em className="text-[var(--tn-fg-2)]">đơn hàng</em>
        </h1>
        {user?.profileCompleted ? (
          <p className="text-[14px] text-[var(--tn-fg-2)] mt-3">
            Xin chào {user.name}, {user.phone || user.email}
          </p>
        ) : (
          <p className="text-[14px] text-[var(--tn-fg-2)] mt-3 max-w-xl">
            Đơn hàng được lưu theo thiết bị của bạn. Sau lần mua đầu tiên, thông tin giao hàng sẽ được ghi nhớ tự động.
          </p>
        )}
      </div>

      <div className="max-w-[1400px] mx-auto px-5 md:px-10 py-8 md:py-10">
      <div className="max-w-3xl space-y-4">
        {!sessionReady || loading ? (
          <p className="text-[15px] text-[var(--tn-fg-3)] text-center py-16">Đang tải đơn hàng…</p>
        ) : orders.length === 0 ? (
          <div className="text-center py-16 space-y-4">
            <p className="text-[15px] text-[var(--tn-fg-2)]">Bạn chưa có đơn hàng nào.</p>
            <Link href="/" className={buttonVariants({ variant: 'primary' })}>
              Khám phá sản phẩm
            </Link>
          </div>
        ) : (
          orders.map((order) => <OrderRow key={order.orderCode} order={order} />)
        )}

        <p className="text-[12px] text-[var(--tn-fg-3)] pt-6">
          Cần hỗ trợ?{' '}
          <Link href="/lien-he" className="underline hover:text-[var(--tn-fg-1)]">
            Liên hệ Thiên Nga
          </Link>
        </p>
      </div>
      </div>
    </div>
  );
}
