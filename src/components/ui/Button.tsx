'use client';

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/**
 * Button — Thiên Nga Store
 *
 * Spec (IMPLEMENTATION_GUIDE.md §2.1):
 *   border-radius:  2px (rounded-button)
 *   text:           Inter 500, uppercase, letter-spacing 0.08em
 *   transition:     180ms
 *
 * Variants:
 *   primary  — bg --tn-primary, color white; hover --tn-primary-hover
 *   outline  — transparent, border 1px --tn-fg-1; hover bg --tn-fg-1 color white
 *   ghost    — transparent; hover bg --tn-bg-elevated
 *   danger   — bg --tn-danger
 */
export const buttonVariants = cva(
  [
    // Base
    'inline-flex items-center justify-center gap-2',
    'font-body font-medium whitespace-nowrap',
    'tracking-[0.005em]',
    'rounded-button',
    'transition-all duration-fast active:scale-[0.98]',
    'focus:outline-none focus-visible:outline-[2px] focus-visible:outline-offset-2 focus-visible:outline-[var(--tn-fg-1)]',
    'disabled:opacity-50 disabled:cursor-not-allowed',
  ].join(' '),
  {
    variants: {
      variant: {
        // ── Dark filled CTA ──────────────────────────
        primary: [
          'bg-[var(--tn-primary)] text-white',
          'hover:bg-[var(--tn-primary-hover)]',
          'active:bg-[var(--tn-primary-press)]',
        ].join(' '),

        // ── Outline (border --tn-fg-1) ───────────────
        // Used on dark backgrounds (hero "Xem video") or where secondary action needs weight
        outline: [
          'bg-transparent text-[var(--tn-fg-1)]',
          'border border-[var(--tn-fg-1)]',
          'hover:bg-[var(--tn-fg-1)] hover:text-white',
          'active:opacity-80',
        ].join(' '),

        // ── Ghost (no border, subtle hover) ─────────
        ghost: [
          'bg-transparent text-[var(--tn-fg-1)]',
          'hover:bg-[var(--tn-bg-elevated)]',
          'active:opacity-70',
        ].join(' '),

        // ── Danger ──────────────────────────────────
        danger: [
          'bg-[var(--tn-danger)] text-white',
          'hover:opacity-90',
          'active:opacity-80',
        ].join(' '),
      },

      size: {
        sm: 'px-[14px] py-[9px] text-[12.5px]',
        md: 'px-[22px] py-[13px] text-[13.5px]',
        lg: 'px-[28px] py-[16px] text-[14.5px]',
      },

      fullWidth: {
        true: 'w-full',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      isLoading,
      disabled,
      children,
      ...props
    },
    ref
  ) => (
    <button
      className={cn(buttonVariants({ variant, size, fullWidth }), className)}
      disabled={disabled ?? isLoading}
      ref={ref}
      {...props}
    >
      {isLoading && (
        <svg
          className="animate-spin h-4 w-4 flex-shrink-0"
          xmlns="http://www.w3.org/2000/svg"
          fill="none"
          viewBox="0 0 24 24"
          aria-hidden
        >
          <circle className="opacity-25" cx="12" cy="12" r="10"
            stroke="currentColor" strokeWidth="4" />
          <path className="opacity-75" fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
        </svg>
      )}
      {children}
    </button>
  )
);
Button.displayName = 'Button';

export default Button;
