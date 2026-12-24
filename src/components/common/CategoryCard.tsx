import Link from 'next/link';
import Image from 'next/image';
import { ArrowUpRight } from 'lucide-react';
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
      className={cn('group block', className)}
    >
      <div
        className={cn(
          'relative overflow-hidden bg-[var(--tn-accent-soft)]',
          featured ? 'aspect-[4/5] sm:aspect-auto sm:min-h-[520px]' : 'aspect-[3/4]'
        )}
      >
        <Image
          src={imageUrl}
          alt=""
          fill
          sizes={
            featured
              ? '(max-width: 768px) 100vw, 50vw'
              : '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw'
          }
          priority={priority}
          className="object-cover transition-transform duration-slow ease-smooth group-hover:scale-[1.03]"
        />
      </div>
      <div className="flex items-baseline justify-between gap-3 mt-3">
        <h3
          className={cn(
            'font-display font-medium text-[var(--tn-fg-1)] leading-[1.2]',
            featured ? 'text-[30px] md:text-[36px]' : 'text-[22px] md:text-[24px]'
          )}
        >
          {category.name}
        </h3>
        <ArrowUpRight
          className="w-4 h-4 shrink-0 text-[var(--tn-fg-3)] transition-all duration-fast group-hover:text-[var(--tn-fg-1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          strokeWidth={1.5}
          aria-hidden
        />
      </div>
      {category.description ? (
        <p className="mt-1.5 text-[13px] text-[var(--tn-fg-3)] line-clamp-2 max-w-md">
          {category.description}
        </p>
      ) : null}
    </Link>
  );
}
