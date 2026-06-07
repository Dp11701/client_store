'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { useCartStore } from '@/store/cart';
import { cn } from '@/lib/utils';

export default function CartToast() {
  const toast = useCartStore((s) => s.toast);
  const dismiss = useCartStore((s) => s.dismissToast);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(dismiss, toast.variant === 'success' ? 4_200 : 3_200);
    return () => clearTimeout(id);
  }, [toast, dismiss]);

  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'fixed top-20 md:top-24 left-1/2 z-[60] tn-toast-in',
        'max-w-[min(440px,calc(100vw-2rem))]',
        'border shadow-[0_8px_32px_rgba(42,37,32,0.14)]',
        'text-[13px] font-medium',
        toast.variant === 'success'
          ? 'bg-[var(--tn-fg-1)] text-white border-[var(--tn-fg-1)]'
          : 'bg-[var(--tn-bg-surface)] text-[var(--tn-danger)] border-[var(--tn-danger)]'
      )}
    >
      <div className="px-5 pr-9 py-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-4">
        <p className="text-center sm:text-left leading-snug">{toast.message}</p>
        {toast.variant === 'success' && toast.href && (
          <Link
            href={toast.href}
            onClick={dismiss}
            className="shrink-0 text-center text-[11px] uppercase tracking-[0.14em]
                       underline underline-offset-2 hover:opacity-80 transition-opacity"
          >
            {toast.hrefLabel ?? 'Xem giỏ'}
          </Link>
        )}
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Đóng thông báo"
        className="absolute top-1 right-1 w-7 h-7 flex items-center justify-center
                   opacity-60 hover:opacity-100 transition-opacity text-[16px] leading-none"
      >
        ×
      </button>
    </div>
  );
}
