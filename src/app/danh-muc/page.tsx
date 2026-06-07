import Link from 'next/link';
import { fetchCategories } from '@/lib/api';

export default async function CategoriesHubPage() {
  const categories = await fetchCategories();

  return (
    <div className="bg-[var(--tn-bg-page)] min-h-screen pb-20 md:pb-0">
      <div className="border-b border-[var(--tn-border)] px-6 md:px-12 pt-10 pb-8">
        <p className="text-eyebrow text-[var(--tn-fg-2)] mb-3">BỘ SƯU TẬP</p>
        <h1 className="font-display italic text-[40px] md:text-[56px] text-[var(--tn-fg-1)] leading-tight">
          Danh mục
        </h1>
        <p className="text-[15px] text-[var(--tn-fg-2)] mt-3 max-w-xl">
          Khám phá đầm, áo, vest và phụ kiện — chế tác cho phong cách công sở thanh lịch.
        </p>
      </div>

      <div className="max-w-[1440px] mx-auto px-4 md:px-12 py-10">
        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {categories.map((cat) => (
            <li key={cat.id}>
              <Link
                href={`/danh-muc/${cat.slug}`}
                className="group flex min-h-[120px] items-center justify-center border border-[var(--tn-border)]
                           bg-[var(--tn-bg-surface)] px-6 py-8 text-center
                           hover:border-[var(--tn-fg-1)] hover:bg-[var(--tn-accent-soft)] transition-colors duration-fast"
              >
                <h2 className="font-display italic text-[26px] md:text-[28px] text-[var(--tn-fg-1)] leading-tight">
                  {cat.name}
                </h2>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
