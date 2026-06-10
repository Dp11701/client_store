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
        ? 'font-display text-[22px] md:text-[26px] text-white leading-none'
        : 'font-display text-[26px] md:text-[28px] text-white leading-none';

    return (
      <p className={cn(textClass, className)} aria-live="polite">
        <span className="text-[var(--tn-accent)]">{pad(left.h)}</span>
        <span className="text-white/70 text-[14px] md:text-[16px] font-body font-normal mx-1">
          giờ
        </span>
        <span className="text-[var(--tn-accent)]">:</span>
        <span className="text-[var(--tn-accent)] ml-1">{pad(left.m)}</span>
        <span className="text-white/70 text-[14px] md:text-[16px] font-body font-normal mx-1">
          phút
        </span>
        <span className="text-[var(--tn-accent)]">:</span>
        <span className="text-[var(--tn-accent)] ml-1">{pad(left.s)}</span>
        <span className="text-white/70 text-[14px] md:text-[16px] font-body font-normal ml-1">
          giây
        </span>
      </p>
    );
  }

  const numClass =
    size === 'sm'
      ? 'font-display text-[24px] leading-none text-white'
      : 'font-display text-[28px] leading-none text-white';

  const labelClass =
    size === 'sm'
      ? 'text-[8px] uppercase tracking-[0.12em] text-white/60 mt-1'
      : 'text-[9px] uppercase tracking-[0.14em] text-white/70 mt-1';

  const sepClass =
    size === 'sm'
      ? 'font-display text-[20px] text-[var(--tn-accent)] leading-none pb-4'
      : 'font-display text-[24px] text-[var(--tn-accent)] leading-none pb-4';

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
            <div className={numClass}>{pad(value)}</div>
            <div className={labelClass}>{label}</div>
          </div>
          {i < 2 && <span className={sepClass}>:</span>}
        </div>
      ))}
    </div>
  );
}
