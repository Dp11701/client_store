'use client';

import { cn } from '@/lib/utils';

const FLOW_STEPS = [
  'Nhập số đo / tải ảnh',
  'Phân tích & ảnh tham khảo',
  'Chọn size & mua tự tin',
] as const;

export interface StylistPromoCardProps {
  onSizeAdvice: () => void;
  onTryOn: () => void;
  className?: string;
}

export function StylistPromoCard({
  onSizeAdvice,
  onTryOn,
  className,
}: Readonly<StylistPromoCardProps>) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-[var(--tn-radius-lg)] border border-[var(--tn-border-strong)]',
        'bg-[#131313] text-white p-5 sm:p-6',
        className
      )}
    >
      <div
        className="pointer-events-none absolute -top-12 -right-8 h-40 w-40 rounded-full opacity-80"
        style={{
          background: 'radial-gradient(circle, rgba(201, 168, 126, 0.28) 0%, transparent 70%)',
        }}
        aria-hidden
      />

      <div className="relative">
        <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--tn-accent)] mb-2">
          Độc quyền tại Thiên Nga
        </p>
        <h3 className="font-display italic text-[22px] sm:text-[26px] leading-tight text-white">
          Stylist AI riêng
          <span className="block text-[17px] sm:text-[19px] not-italic font-body font-normal text-white/85 mt-0.5">
            của bạn — chỉ trong vài giây.
          </span>
        </h3>

        <div className="mt-5 flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={onSizeAdvice}
            className="flex-1 px-4 py-3 text-[13px] font-medium bg-white text-[#131313] hover:bg-[var(--tn-accent-soft)] transition-colors"
          >
            Tư vấn size cho tôi
          </button>
          <button
            type="button"
            onClick={onTryOn}
            className="flex-1 px-4 py-3 text-[13px] font-medium border border-white/35 text-white hover:bg-white/10 transition-colors"
          >
            Xem thử với sản phẩm mẫu
          </button>
        </div>

        <ol className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
          {FLOW_STEPS.map((label, index) => (
            <li key={label} className="flex items-start gap-2.5 text-[12px] text-white/75 leading-snug">
              <span className="flex-shrink-0 w-5 h-5 flex items-center justify-center rounded-full bg-white/12 text-[10px] font-semibold text-[var(--tn-accent)]">
                {index + 1}
              </span>
              <span>{label}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
