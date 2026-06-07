import EmptyState from '@/components/ui/EmptyState';

export default function CategoryNotFound() {
  return (
    <EmptyState
      title="Không tìm thấy danh mục"
      description="Danh mục không tồn tại hoặc chưa có sản phẩm."
      actionLabel="Xem tất cả danh mục"
      actionHref="/danh-muc"
    />
  );
}
