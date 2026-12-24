'use client';

import { cn } from '@/lib/utils';

export interface StylistFabProps {
  onClick: () => void;
  className?: string;
  hidden?: boolean;
}

export function StylistFab({ onClick, className, hidden }: Readonly<StylistFabProps>) {
  if (hidden) return null;

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'tn-fab-pulse fixed z-40 flex items-center gap-3',
        'bottom-28 right-4 md:bottom-6 md:right-6',
        'px-4 py-3 rounded-full bg-[#131313] text-white',
        'shadow-[0_8px_24px_rgba(0,0,0,0.22)] hover:bg-[#2e2e2c] transition-colors',
        className
      )}
      aria-label="Mở Stylist AI — tư vấn size và thử đồ"
    >
      <span
        className="flex-shrink-0 w-9 h-9 flex items-center justify-center rounded-full bg-white/10 text-[var(--tn-accent)] text-lg"
        aria-hidden
      >
        ✦
      </span>
      <span className="text-left pr-1 hidden sm:block">
        <span className="block text-[13px] font-semibold leading-tight">Stylist riêng</span>
        <span className="block text-[11px] text-white/70 leading-tight">Tư vấn size & thử đồ</span>
      </span>
      <span className="text-left pr-1 sm:hidden">
        <span className="block text-[12px] font-semibold leading-tight">Stylist riêng</span>
      </span>
    </button>
  );
}
