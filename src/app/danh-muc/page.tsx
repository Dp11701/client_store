import Link from 'next/link';
import CategoryCard from '@/components/common/CategoryCard';
import { fetchCategories } from '@/lib/api';
import { cn } from '@/lib/utils';

export default async function CategoriesHubPage() {
  const categories = await fetchCategories();

  return (
    <div className="bg-[var(--tn-bg-page)] min-h-screen pb-20 md:pb-0">
      <div className="border-b border-[var(--tn-border)] px-6 md:px-12 pt-10 pb-8">
        <p className="text-eyebrow text-[var(--tn-fg-2)] mb-3">BỘ SƯU TẬP</p>
        <h1 className="font-display italic text-[40px] md:text-[56px] text-[var(--tn-fg-1)] leading-tight">
          Danh mục
        </h1>
        <p className="text-[15px] text-[var(--tn-fg-2)] mt-3 max-w-xl leading-relaxed">
          Khám phá đầm, áo, vest và phụ kiện — chế tác cho phong cách công sở thanh lịch.
        </p>
      </div>

      <div className="max-w-[1440px] mx-auto px-6 md:px-12 py-10 md:py-14">
        {categories.length === 0 ? (
          <p className="text-center text-[var(--tn-fg-3)] py-16">Chưa có danh mục từ API.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {categories.map((cat, i) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  size={i === 0 ? 'featured' : 'default'}
                  priority={i < 2}
                  className={cn(i === 0 && 'col-span-2 row-span-2')}
                />
              ))}
            </div>

            <div className="mt-14 md:mt-16 pt-10 border-t border-[var(--tn-border)] flex flex-col md:flex-row md:items-center md:justify-between gap-6">
              <div>
                <p className="text-eyebrow text-[var(--tn-primary)] mb-2">MỚI VỀ · SALE</p>
                <h2 className="font-display italic text-[28px] md:text-[32px] text-[var(--tn-fg-1)]">
                  Không tìm thấy phong cách của bạn?
                </h2>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/tim-kiem?tag=Mới+về"
                  className="inline-flex items-center justify-center px-6 py-3 border border-[var(--tn-fg-1)] text-[13px] font-medium uppercase tracking-[0.08em] text-[var(--tn-fg-1)] hover:bg-[var(--tn-fg-1)] hover:text-white transition-colors duration-fast"
                >
                  Hàng mới về
                </Link>
                <Link
                  href="/tim-kiem?tag=Sale"
                  className="inline-flex items-center justify-center px-6 py-3 bg-[var(--tn-primary)] text-white text-[13px] font-medium uppercase tracking-[0.08em] hover:bg-[var(--tn-primary-hover)] transition-colors duration-fast"
                >
                  Đang sale
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
