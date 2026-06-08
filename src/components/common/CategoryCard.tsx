import Link from 'next/link';
import Image from 'next/image';
import { resolveProductImageUrl } from '@/lib/product';
import type { Category } from '@/types';
import { cn } from '@/lib/utils';

const FALLBACK_IMAGES: Record<string, string> = {
  'dam-cong-so':
    'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=800&h=1067&fit=crop&q=80',
  'ao-cong-so':
    'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?w=800&h=1067&fit=crop&q=80',
  vest: 'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=800&h=1067&fit=crop&q=80',
  'phu-kien':
    'https://images.unsplash.com/photo-1611601322175-ef8ec8c85f01?w=800&h=1067&fit=crop&q=80',
};

const DEFAULT_FALLBACK =
  'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=800&h=1067&fit=crop&q=80';

export function getCategoryImageUrl(category: Pick<Category, 'slug' | 'image'>) {
  const raw = category.image?.trim() || FALLBACK_IMAGES[category.slug] || DEFAULT_FALLBACK;
  return resolveProductImageUrl(raw);
}

export interface CategoryCardProps {
  category: Category;
  className?: string;
  priority?: boolean;
  size?: 'default' | 'featured';
}

export default function CategoryCard({
  category,
  className,
  priority = false,
  size = 'default',
}: Readonly<CategoryCardProps>) {
  const imageUrl = getCategoryImageUrl(category);
  const featured = size === 'featured';

  return (
    <Link
      href={`/danh-muc/${category.slug}`}
      aria-label={category.name}
      className={cn(
        'group relative block overflow-hidden border border-[var(--tn-border)] bg-[var(--tn-accent-soft)]',
        'transition-[border-color,transform] duration-fast',
        'hover:border-[var(--tn-fg-1)] hover:-translate-y-0.5',
        featured ? 'aspect-[4/5] sm:aspect-auto sm:min-h-[520px]' : 'aspect-[3/4]',
        className
      )}
    >
      <Image
        src={imageUrl}
        alt={category.name}
        fill
        sizes={
          featured
            ? '(max-width: 768px) 100vw, 50vw'
            : '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
        }
        priority={priority}
        className="object-cover transition-transform duration-slow group-hover:scale-[1.04]"
      />

      <div
        className={cn(
          'absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-black/5',
          'transition-opacity duration-fast group-hover:from-black/75'
        )}
      />

      <div className="absolute inset-x-0 bottom-0 p-5 md:p-6">
        <p className="text-eyebrow text-white/70 mb-2">Bộ sưu tập</p>
        <h3
          className={cn(
            'font-display italic text-white leading-tight',
            featured ? 'text-[36px] md:text-[44px]' : 'text-[24px] md:text-[28px]'
          )}
        >
          {category.name}
        </h3>
        {category.description ? (
          <p className="mt-2 text-[13px] md:text-[14px] text-white/75 line-clamp-2 max-w-md">
            {category.description}
          </p>
        ) : null}
        <span
          className={cn(
            'inline-flex items-center gap-2 mt-4 text-[12px] font-medium uppercase tracking-[0.12em]',
            'text-white/90 opacity-0 translate-y-1 transition-all duration-fast',
            'group-hover:opacity-100 group-hover:translate-y-0'
          )}
        >
          Khám phá
          <span aria-hidden>→</span>
        </span>
      </div>
    </Link>
  );
}
