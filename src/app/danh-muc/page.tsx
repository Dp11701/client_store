import Link from 'next/link';
import CategoryCard from '@/components/common/CategoryCard';
import { fetchCategories } from '@/lib/api';
import { cn } from '@/lib/utils';

export const revalidate = 60;

export default async function CategoriesHubPage() {
  const categories = await fetchCategories({ lenientAtBuild: true });

  return (
    <div className="bg-[var(--tn-bg-page)] min-h-[100dvh] pb-20 md:pb-0">
      <div className="max-w-[1400px] mx-auto px-5 md:px-10 pt-10 md:pt-14">
        <h1 className="font-display font-medium text-[40px] md:text-[56px] leading-[1.1] text-[var(--tn-fg-1)]">
          Tất cả <em className="text-[var(--tn-fg-2)]">danh mục</em>
        </h1>
        <p className="text-[15px] text-[var(--tn-fg-2)] mt-4 max-w-xl leading-relaxed">
          Đầm, áo, vest và phụ kiện, chế tác cho phong cách công sở thanh lịch.
        </p>
      </div>

      <div className="max-w-[1400px] mx-auto px-5 md:px-10 py-10 md:py-14">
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
                <h2 className="font-display font-medium text-[30px] md:text-[38px] leading-[1.12] text-[var(--tn-fg-1)]">
                  Chưa thấy <em className="text-[var(--tn-fg-2)]">phong cách của bạn?</em>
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
