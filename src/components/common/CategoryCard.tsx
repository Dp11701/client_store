'use client';

import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import FadeImage from '@/components/common/FadeImage';
import { resolveProductImageUrl } from '@/lib/product';
import type { Category } from '@/types';
import { cn } from '@/lib/utils';

/**
 * A category's own cover, else the image the caller offers (usually a product
 * from that category). Never a stock photo: with nothing to show, the card
 * falls back to the category name set in display type.
 */
export function getCategoryImageUrl(
  category: Pick<Category, 'image'>,
  fallbackImage?: string
): string | null {
  const raw = category.image?.trim() || fallbackImage?.trim();
  return raw ? resolveProductImageUrl(raw) : null;
}

export interface CategoryCardProps {
  category: Category;
  className?: string;
  priority?: boolean;
  size?: 'default' | 'featured';
  /** Shown when the category has no cover of its own. */
  fallbackImage?: string;
  /** Number of products in the category, shown beside the name. */
  count?: number;
  /** Small type and name only on phones, for rows of three or more tiles. */
  compact?: boolean;
}

export default function CategoryCard({
  category,
  className,
  priority = false,
  size = 'default',
  fallbackImage,
  count,
  compact = false,
}: Readonly<CategoryCardProps>) {
  const imageUrl = getCategoryImageUrl(category, fallbackImage);
  const featured = size === 'featured';

  return (
    <Link
      href={`/danh-muc/${category.slug}`}
      aria-label={category.name}
      className={cn('group block', className)}
    >
      <div
        className={cn(
          'relative overflow-hidden bg-(--tn-accent-soft)',
          featured ? 'aspect-[4/5]' : 'aspect-[3/4]'
        )}
      >
        {imageUrl ? (
          <FadeImage
            src={imageUrl}
            alt=""
            fill
            sizes={
              featured
                ? '(max-width: 767px) 90vw, 45vw'
                : compact
                  ? '(max-width: 767px) 30vw, 40vw'
                  : '(max-width: 767px) 45vw, 31vw'
            }
            preload={priority}
            className="object-cover group-hover:scale-[1.045]"
          />
        ) : (
          <span
            aria-hidden
            className={cn(
              'absolute inset-0 flex items-center justify-center px-4 text-center font-display italic text-(--tn-fg-3) md:text-[34px] leading-[1.15]',
              compact ? 'text-[18px]' : 'text-[28px]'
            )}
          >
            {category.name}
          </span>
        )}
      </div>
      <div className={cn('flex items-baseline justify-between gap-3', compact ? 'mt-2 md:mt-3' : 'mt-3')}>
        <h3
          className={cn(
            'font-display font-medium text-(--tn-fg-1) leading-[1.2]',
            featured
              ? 'text-[28px] md:text-[24px]'
              : compact
                ? 'text-[17px] md:text-[24px]'
                : 'text-[22px] md:text-[24px]'
          )}
        >
          {category.name}
        </h3>
        <span className={cn('flex items-baseline gap-2.5 shrink-0', compact && 'max-md:hidden')}>
          {count ? (
            // Half-width cards on phones have no room for it beside the name.
            <span className={cn('text-eyebrow text-(--tn-fg-3)', !featured && 'max-sm:hidden')}>
              {count} thiết kế
            </span>
          ) : null}
          <ArrowUpRight
            className="w-4 h-4 self-center text-(--tn-fg-3) transition-all duration-fast group-hover:text-(--tn-fg-1) group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            strokeWidth={1.5}
            aria-hidden
          />
        </span>
      </div>
      {category.description ? (
        <p className={cn('mt-1.5 text-[13px] text-(--tn-fg-3) line-clamp-2 max-w-md', compact && 'max-md:hidden')}>
          {category.description}
        </p>
      ) : null}
    </Link>
  );
}
