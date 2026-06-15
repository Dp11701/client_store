'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Badge from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

export function ProductGallery({
  productId,
  title,
  images,
  isSale,
  discountPct,
}: Readonly<{
  productId: string;
  title: string;
  images: string[];
  isSale: boolean;
  discountPct: number;
}>) {
  const [mainIdx, setMainIdx] = useState(0);
  const count = images.length;
  const safeIdx = count > 0 ? Math.min(mainIdx, count - 1) : 0;
  const mainSrc = images[safeIdx] ?? images[0];

  const go = useCallback(
    (delta: number) => {
      if (count <= 1) return;
      setMainIdx((i) => (i + delta + count) % count);
    },
    [count]
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'ArrowRight') go(1);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  if (!mainSrc) {
    return (
      <div className="aspect-3/4 bg-(--tn-accent-soft) flex items-center justify-center text-(--tn-fg-3) text-sm">
        Chưa có ảnh sản phẩm
      </div>
    );
  }

  return (
    <>
      <div className="hidden lg:flex flex-col gap-2 order-2 lg:order-1">
        {images.map((img, i) => (
          <button
            key={`${img}-${i}`}
            type="button"
            onClick={() => setMainIdx(i)}
            className={cn(
              'relative w-16 aspect-3/4 overflow-hidden shrink-0 transition-all duration-300 ease-out bg-(--tn-accent-soft)',
              safeIdx === i
                ? 'ring-[1.5px] ring-(--tn-fg-1) ring-offset-1 opacity-100'
                : 'opacity-50 hover:opacity-85'
            )}
            aria-label={`Xem ảnh ${i + 1}`}
            aria-current={safeIdx === i ? 'true' : undefined}
          >
            <Image src={img} alt="" fill sizes="64px" className="object-cover" />
          </button>
        ))}
      </div>

      <div className="order-1 lg:order-2 group">
        <div
          className="relative aspect-3/4 max-md:min-h-105 max-md:aspect-auto bg-(--tn-accent-soft) overflow-hidden"
          style={{ viewTransitionName: `product-img-${productId}` }}
        >
          {images.map((img, i) => (
            <Image
              key={`${productId}-${img}-${i}`}
              src={img}
              alt={i === safeIdx ? title : ''}
              fill
              priority={i === 0}
              sizes="(max-width: 1024px) 100vw, 55vw"
              className={cn(
                'object-cover transition-opacity duration-500 ease-out',
                safeIdx === i ? 'opacity-100 z-[1]' : 'opacity-0 z-0'
              )}
              aria-hidden={i !== safeIdx}
            />
          ))}
          {isSale && discountPct > 0 && (
            <Badge variant="sale" className="absolute top-4 left-4 z-[2]">
              SALE -{discountPct}%
            </Badge>
          )}
          {count > 1 && (
            <>
              <button
                type="button"
                onClick={() => go(-1)}
                className="absolute left-3 top-1/2 -translate-y-1/2 z-[2] w-10 h-10 rounded-circle
                           bg-white/85 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity duration-300
                           hidden md:flex items-center justify-center"
                aria-label="Ảnh trước"
              >
                ‹
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                className="absolute right-3 top-1/2 -translate-y-1/2 z-[2] w-10 h-10 rounded-circle
                           bg-white/85 hover:bg-white opacity-0 group-hover:opacity-100 transition-opacity duration-300
                           hidden md:flex items-center justify-center"
                aria-label="Ảnh sau"
              >
                ›
              </button>
            </>
          )}
        </div>

        {count > 1 && (
          <div className="lg:hidden flex justify-center gap-2 mt-3">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setMainIdx(i)}
                className={cn(
                  'h-1.5 rounded-pill transition-all duration-300',
                  safeIdx === i ? 'w-6 bg-(--tn-fg-1)' : 'w-2 bg-(--tn-border-strong)'
                )}
                aria-label={`Ảnh ${i + 1}`}
                aria-current={safeIdx === i ? 'true' : undefined}
              />
            ))}
          </div>
        )}

        {count > 1 && (
          <div
            className="lg:hidden flex gap-2 mt-2 overflow-x-auto overscroll-x-contain pb-1 scroll-smooth snap-x snap-mandatory"
            data-scroll-x
          >
            {images.map((img, i) => (
              <button
                key={`m-${img}-${i}`}
                type="button"
                onClick={() => setMainIdx(i)}
                className={cn(
                  'relative w-16 h-[85px] shrink-0 overflow-hidden snap-start transition-all duration-300 bg-(--tn-accent-soft)',
                  safeIdx === i ? 'ring-[1.5px] ring-(--tn-fg-1) ring-offset-1' : 'opacity-55'
                )}
              >
                <Image src={img} alt="" fill sizes="64px" className="object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
