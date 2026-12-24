import Link from 'next/link';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

const STEPS = [
  { label: 'Giỏ hàng', href: '/gio-hang' },
  { label: 'Thông tin', href: '/thanh-toan' },
  { label: 'Xác nhận', href: null },
] as const;

/**
 * Checkout progress shared by the cart and checkout pages.
 * `current` is 1-based: 1 = cart, 2 = details, 3 = review.
 */
export default function CheckoutSteps({
  current,
  className,
}: Readonly<{ current: 1 | 2 | 3; className?: string }>) {
  return (
    <ol
      aria-label="Các bước đặt hàng"
      className={cn(
        'flex items-center gap-3 md:gap-4 font-mono text-[11px] uppercase tracking-[0.12em]',
        className
      )}
    >
      {STEPS.map((step, i) => {
        const idx = i + 1;
        const done = idx < current;
        const active = idx === current;
        const body = (
          <>
            <span
              className={cn(
                'inline-flex items-center justify-center w-[22px] h-[22px] rounded-circle border text-[10px] tracking-normal shrink-0',
                active && 'bg-[var(--tn-fg-1)] border-[var(--tn-fg-1)] text-[var(--tn-bg-page)]',
                done && 'border-[var(--tn-fg-1)] text-[var(--tn-fg-1)]',
                !active && !done && 'border-[var(--tn-border-strong)] text-[var(--tn-fg-3)]'
              )}
            >
              {done ? <Check size={12} strokeWidth={2} aria-hidden /> : idx}
            </span>
            <span className={cn(!active && 'hidden sm:inline')}>{step.label}</span>
          </>
        );
        return (
          <li
            key={step.label}
            aria-current={active ? 'step' : undefined}
            className={cn(
              'flex items-center gap-3 md:gap-4',
              i < STEPS.length - 1 && 'flex-1',
              active || done ? 'text-[var(--tn-fg-1)]' : 'text-[var(--tn-fg-3)]'
            )}
          >
            {done && step.href ? (
              <Link href={step.href} className="flex items-center gap-2 hover:opacity-70 transition-opacity">
                {body}
              </Link>
            ) : (
              <span className="flex items-center gap-2">{body}</span>
            )}
            {i < STEPS.length - 1 && (
              <span
                aria-hidden
                className={cn('flex-1 h-px', done ? 'bg-[var(--tn-fg-1)]' : 'bg-[var(--tn-border-strong)]')}
              />
            )}
          </li>
        );
      })}
    </ol>
  );
}
