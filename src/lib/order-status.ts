export function formatOrderStatus(orderStatus: string, paymentStatus: string): string {
  if (orderStatus === 'cancelled') return 'Đã huỷ';
  if (paymentStatus === 'pending' || paymentStatus === 'cod') {
    if (paymentStatus === 'cod' && orderStatus === 'confirmed') return 'Chờ giao hàng';
    if (paymentStatus === 'pending') return 'Chờ thanh toán';
  }
  if (orderStatus === 'shipping') return 'Đang giao';
  if (orderStatus === 'delivered') return 'Đã giao';
  if (orderStatus === 'confirmed' && paymentStatus === 'paid') return 'Đã xác nhận';
  return 'Đang xử lý';
}

export function orderStatusColor(label: string): string {
  if (label === 'Đã giao' || label === 'Đã xác nhận') return 'text-[var(--tn-success)]';
  if (label === 'Chờ thanh toán') return 'text-[var(--tn-fg-1)]';
  if (label === 'Đang giao') return 'text-[var(--tn-fg-1)]';
  if (label === 'Đã huỷ') return 'text-[var(--tn-danger)]';
  return 'text-[var(--tn-fg-2)]';
}
