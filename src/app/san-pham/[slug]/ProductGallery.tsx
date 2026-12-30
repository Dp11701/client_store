'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Hanger } from '@/components/home/RailStage';
import StudioBackdrop from '@/components/common/StudioBackdrop';
import { cn } from '@/lib/utils';

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/**
 * The piece taken off the home rail and seen head-on: one hanger, one rail,
 * and the product's photos as the faces you can turn it to.
 */
export function ProductGallery({
  productId,
  title,
  images,
}: Readonly<{
  productId: string;
  title: string;
  images: string[];
}>) {
  const [mainIdx, setMainIdx] = useState(0);
  const pieceRef = useRef<HTMLDivElement>(null);
  const count = images.length;
  const safeIdx = count > 0 ? Math.min(mainIdx, count - 1) : 0;

  const show = useCallback(
    (next: number) => {
      if (count <= 1) return;
      const idx = (next + count) % count;
      setMainIdx(idx);
      // The hanger settles after the piece is turned.
      const el = pieceRef.current;
      if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.dataset.swing = 'false';
        void el.offsetWidth;
        el.dataset.swing = 'true';
      }
    },
    [count]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowLeft') show(safeIdx - 1);
      if (e.key === 'ArrowRight') show(safeIdx + 1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [show, safeIdx]);

  return (
    <div className="hang-stage order-1 lg:self-start lg:sticky lg:top-(--tn-header-h) pt-12 lg:pt-14 pb-2">
      <StudioBackdrop />
      <div className="hang-rail" style={{ top: 'var(--hang-top)' }} aria-hidden />

      <Link
        href="/"
        className="absolute right-0 top-0 z-[2] inline-flex items-center gap-2 h-9 pl-4 pr-3 rounded-pill border border-(--tn-border-strong) bg-(--tn-bg-page) text-[12.5px] text-(--tn-fg-1) transition-colors duration-fast hover:border-(--tn-fg-1)"
      >
        Về thanh treo
        <X className="w-3.5 h-3.5" strokeWidth={1.5} aria-hidden />
      </Link>

      {/* Starts with one swing, as if just hung up. */}
      <div ref={pieceRef} className="hang-piece" data-swing="true">
        <Hanger />
        <div
          className="rail-photo"
          style={{ viewTransitionName: `product-img-${productId}` }}
        >
          {count === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-(--tn-fg-3) text-sm">
              Chưa có ảnh sản phẩm
            </div>
          ) : (
            images.map((img, i) => (
              <Image
                key={`${productId}-${img}-${i}`}
                src={img}
                alt={i === safeIdx ? title : ''}
                fill
                priority={i === 0}
                sizes="(max-width: 1023px) 80vw, 45vw"
                className={cn(
                  'object-cover transition-opacity duration-500 ease-out',
                  safeIdx === i ? 'opacity-100 z-[1]' : 'opacity-0 z-0'
                )}
                aria-hidden={i !== safeIdx}
              />
            ))
          )}
        </div>
      </div>

      {count > 1 ? (
        <div className="relative flex items-center justify-between gap-4 mt-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => show(safeIdx - 1)}
              aria-label="Ảnh trước"
              className="w-9 h-9 rounded-circle border border-(--tn-border-strong) flex items-center justify-center text-(--tn-fg-1) transition-colors duration-fast hover:border-(--tn-fg-1) active:scale-[0.96]"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => show(safeIdx + 1)}
              aria-label="Ảnh sau"
              className="w-9 h-9 rounded-circle border border-(--tn-border-strong) flex items-center justify-center text-(--tn-fg-1) transition-colors duration-fast hover:border-(--tn-fg-1) active:scale-[0.96]"
            >
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden />
            </button>
          </div>

          <div
            className="flex items-center gap-0.5 p-1 rounded-pill bg-(--tn-bg-elevated)"
            role="group"
            aria-label="Chọn ảnh"
          >
            {images.map((img, i) => (
              <button
                key={`pill-${img}-${i}`}
                type="button"
                onClick={() => show(i)}
                aria-label={`Ảnh ${i + 1}`}
                aria-pressed={safeIdx === i}
                className={cn(
                  'min-w-9 h-7 px-2.5 rounded-pill font-mono text-[10.5px] tracking-[0.06em] transition-colors duration-fast',
                  safeIdx === i
                    ? 'bg-(--tn-fg-1) text-(--tn-bg-surface)'
                    : 'text-(--tn-fg-2) hover:text-(--tn-fg-1)'
                )}
              >
                {pad(i + 1)}
              </button>
            ))}
          </div>

          <p className="text-eyebrow text-(--tn-fg-3) hidden sm:block tabular-nums">
            {pad(safeIdx + 1)} / {pad(count)}
          </p>
        </div>
      ) : null}
    </div>
  );
}
