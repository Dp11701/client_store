'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';

interface TimeLeft {
  h: number;
  m: number;
  s: number;
  expired: boolean;
}

function calcTimeLeft(endDate: Date): TimeLeft {
  const diff = Math.max(0, endDate.getTime() - Date.now());
  const expired = diff === 0;
  return {
    h: Math.floor(diff / 3_600_000),
    m: Math.floor((diff % 3_600_000) / 60_000),
    s: Math.floor((diff % 60_000) / 1_000),
    expired,
  };
}

function pad(n: number) {
  return String(n).padStart(2, '0');
}

export function Countdown({
  endDate,
  size = 'md',
  format = 'cards',
  className,
  onExpire,
}: Readonly<{
  endDate: Date;
  size?: 'sm' | 'md';
  format?: 'cards' | 'inline';
  className?: string;
  /** Gọi một lần khi đếm về 0 */
  onExpire?: () => void;
}>) {
  const [left, setLeft] = useState<TimeLeft>(() => calcTimeLeft(endDate));

  useEffect(() => {
    let fired = false;
    const tick = () => {
      const next = calcTimeLeft(endDate);
      setLeft(next);
      if (next.expired && !fired) {
        fired = true;
        onExpire?.();
      }
    };
    tick();
    const id = setInterval(tick, 1_000);
    return () => clearInterval(id);
  }, [endDate, onExpire]);

  if (format === 'inline') {
    const textClass =
      size === 'sm'
        ? 'font-mono tabular-nums text-[18px] md:text-[20px] leading-none'
        : 'font-mono tabular-nums text-[20px] md:text-[22px] leading-none';

    return (
      <p className={cn(textClass, className)} aria-live="polite">
        <span suppressHydrationWarning>{pad(left.h)}</span>
        <span className="opacity-60 text-[12px] md:text-[13px] font-body font-normal mx-1">
          giờ
        </span>
        <span className="opacity-40">:</span>
        <span className="ml-1" suppressHydrationWarning>{pad(left.m)}</span>
        <span className="opacity-60 text-[12px] md:text-[13px] font-body font-normal mx-1">
          phút
        </span>
        <span className="opacity-40">:</span>
        <span className="ml-1" suppressHydrationWarning>{pad(left.s)}</span>
        <span className="opacity-60 text-[12px] md:text-[13px] font-body font-normal ml-1">
          giây
        </span>
      </p>
    );
  }

  const numClass =
    size === 'sm'
      ? 'font-mono tabular-nums text-[20px] leading-none'
      : 'font-mono tabular-nums text-[24px] leading-none';

  const labelClass =
    size === 'sm'
      ? 'font-mono text-[9px] uppercase tracking-[0.12em] opacity-60 mt-1.5'
      : 'font-mono text-[9.5px] uppercase tracking-[0.14em] opacity-60 mt-1.5';

  const sepClass =
    size === 'sm'
      ? 'font-mono text-[16px] opacity-40 leading-none pb-4'
      : 'font-mono text-[18px] opacity-40 leading-none pb-4';

  const units = [
    { value: left.h, label: 'Giờ' },
    { value: left.m, label: 'Phút' },
    { value: left.s, label: 'Giây' },
  ] as const;

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {units.map(({ value, label }, i) => (
        <div key={label} className="flex items-center gap-3">
          <div className="text-center min-w-[2ch]">
            <div className={numClass} suppressHydrationWarning>{pad(value)}</div>
            <div className={labelClass}>{label}</div>
          </div>
          {i < 2 && <span className={sepClass}>:</span>}
        </div>
      ))}
    </div>
  );
}
