'use client';

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * Badge — Thiên Nga Store
 *
 * Spec (IMPLEMENTATION_GUIDE.md §2.3):
 *   padding:        5px 9px
 *   font:           Inter 500 10px/1
 *   letter-spacing: 0.16em
 *   text-transform: uppercase
 *   border-radius:  2px  ← editorial fashion, NOT pill
 *
 * Variants:
 *   dark  — bg: --tn-fg-1,    color: white
 *   sale  — bg: --tn-danger,  color: white
 *   new   — bg: white,        color: --tn-fg-1, border: 1px solid --tn-fg-1
 *   gold  — bg: --tn-accent,  color: --tn-fg-1
 */
const badgeVariants = cva(
  [
    'inline-flex items-center gap-1',
    'rounded-pill',
    'px-[9px] py-[5px]',
    'text-[10px] font-normal leading-none',
    'uppercase tracking-[0.1em]',
    'font-mono',
  ].join(' '),
  {
    variants: {
      variant: {
        dark:    'bg-[var(--tn-fg-1)] text-white',
        sale:    'bg-[var(--tn-danger)] text-white',
        new:     'bg-[var(--tn-bg-surface)] text-[var(--tn-fg-1)] border border-[var(--tn-fg-1)]',
        gold:    'bg-[var(--tn-accent)] text-[var(--tn-fg-1)]',
        success: 'bg-[var(--tn-success)] text-white',
      },
    },
    defaultVariants: {
      variant: 'dark',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  )
);
Badge.displayName = 'Badge';

export default Badge;

// ── Star Rating ──────────────────────────────────────────────────────────────

/**
 * StarRating — 5 sao, màu --tn-accent
 * Size sm = 12px (in card), md = 16px, lg = 18px (in review block)
 */
const STAR_SIZE: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-3 h-3',
  md: 'w-4 h-4',
  lg: 'w-[18px] h-[18px]',
};

export function StarRating({
  rating,
  count = 5,
  size = 'md',
  interactive = false,
  onChange,
}: Readonly<{
  rating: number;
  count?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onChange?: (rating: number) => void;
}>) {
  const sizeClass = STAR_SIZE[size];

  return (
    <div className="flex gap-[2px]" role="img" aria-label={`${rating} trên 5 sao`}>
      {Array.from({ length: count }, (_, i) => i).map((i) => {
        const filled = i < Math.floor(rating);
        const half   = !filled && i < rating;

        return (
          <button
            key={i}
            type="button"
            onClick={() => interactive && onChange?.(i + 1)}
            disabled={!interactive}
            className={cn(
              sizeClass,
              'flex-shrink-0',
              interactive
                ? 'cursor-pointer hover:scale-110 transition-transform duration-fast'
                : 'cursor-default'
            )}
            aria-label={interactive ? `${i + 1} sao` : undefined}
          >
            <svg viewBox="0 0 20 20" className="w-full h-full">
              {half ? (
                // Half-star: clip left half filled, right half empty
                <>
                  <defs>
                    <clipPath id={`half-${i}`}>
                      <rect x="0" y="0" width="10" height="20" />
                    </clipPath>
                  </defs>
                  <path
                    d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"
                    fill="var(--tn-fg-3)"
                    opacity="0.25"
                  />
                  <path
                    d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"
                    fill="var(--tn-fg-1)"
                    clipPath={`url(#half-${i})`}
                  />
                </>
              ) : (
                <path
                  d="M10 15l-5.878 3.09 1.123-6.545L.489 6.91l6.572-.955L10 0l2.939 5.955 6.572.955-4.756 4.635 1.123 6.545z"
                  fill={filled ? 'var(--tn-fg-1)' : 'var(--tn-fg-3)'}
                  opacity={filled ? 1 : 0.25}
                />
              )}
            </svg>
          </button>
        );
      })}
    </div>
  );
}
