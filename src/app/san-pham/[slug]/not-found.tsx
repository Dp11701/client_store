import EmptyState from '@/components/ui/EmptyState';

export default function ProductNotFound() {
  return (
    <EmptyState
      title="Không tìm thấy sản phẩm"
      description="Sản phẩm không tồn tại hoặc đã ngừng kinh doanh."
      actionLabel="Khám phá danh mục"
      actionHref="/danh-muc"
    />
  );
}
