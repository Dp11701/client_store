import EmptyState from '@/components/ui/EmptyState';

export default function NotFound() {
  return (
    <EmptyState
      eyebrow="404"
      title="Trang không tồn tại"
      description="Đường dẫn có thể đã thay đổi hoặc trang đã được gỡ bỏ. Hãy quay về trang chủ hoặc dùng tìm kiếm."
      actionLabel="Về trang chủ"
      actionHref="/"
    />
  );
}
