import type { MyOrderSummary } from '@/lib/api';

export interface OrderStats {
  totalOrders: number;
  totalSpent: number;
  pendingPayment: number;
  inProgress: number;
  delivered: number;
  cancelled: number;
  totalItems: number;
  avgOrderValue: number;
}

function isPaid(order: MyOrderSummary) {
  return order.paymentStatus === 'paid' || order.paymentStatus === 'cod';
}

export function computeOrderStats(orders: MyOrderSummary[]): OrderStats {
  const totalOrders = orders.length;
  const paid = orders.filter(isPaid);
  const totalSpent = paid.reduce((sum, o) => sum + o.total, 0);
  const pendingPayment = orders.filter((o) => o.paymentStatus === 'pending').length;
  const delivered = orders.filter((o) => o.orderStatus === 'delivered').length;
  const cancelled = orders.filter(
    (o) => o.orderStatus === 'cancelled' || o.paymentStatus === 'cancelled',
  ).length;
  const inProgress = orders.filter(
    (o) =>
      !cancelled &&
      o.orderStatus !== 'delivered' &&
      (o.orderStatus === 'shipping' ||
        o.orderStatus === 'confirmed' ||
        o.orderStatus === 'pending'),
  ).length;
  const totalItems = orders.reduce(
    (sum, o) => sum + o.items.reduce((n, i) => n + i.quantity, 0),
    0,
  );
  const avgOrderValue = paid.length > 0 ? Math.round(totalSpent / paid.length) : 0;

  return {
    totalOrders,
    totalSpent,
    pendingPayment,
    inProgress,
    delivered,
    cancelled,
    totalItems,
    avgOrderValue,
  };
}

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  vietqr: 'Chuyển khoản QR',
  cod: 'Thanh toán khi nhận',
};

export const SHIPPING_METHOD_LABELS: Record<string, string> = {
  standard: 'Tiêu chuẩn',
  express: 'Nhanh',
  overnight: 'Hỏa tốc',
  pickup: 'Nhận tại cửa hàng',
};
