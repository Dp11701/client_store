'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { Hanger } from '@/components/home/RailStage';
import StudioBackdrop from '@/components/common/StudioBackdrop';
import { cn } from '@/lib/utils';

/** Shared with the detail tab so the same photo is one download, not two. */
export const GALLERY_SIZES =
  // Phones with dense screens get the 640-wide file (about 2.4 device pixels per CSS pixel
  // in this slot): a third fewer pixels to download, decode and draw than the 828-wide one,
  // and the same file the product cards already fetched.
  '(max-width: 1023px) and (min-resolution: 2.5dppx) min(48vw, 213px), (max-width: 1023px) min(70vw, 400px), 40vw';

/** In the swipe strip, how many photos past the current one are fetched ahead of the finger. */
const AHEAD = 2;

/** More photos than this and the numbered buttons no longer fit a phone: the counter takes over. */
const MAX_PILLS = 6;

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/**
 * The piece taken off the home rail and seen head-on: one hanger, one rail,
 * and the product's photos as the faces you can turn it to.
 *
 * Only the photo on show is fetched with the page. The next one is fetched
 * quietly once that has arrived, and the rest when the visitor turns to them,
 * so a phone does not download the whole set to show a single picture.
 *
 * On phones and tablets the photos sit side by side in a strip the visitor
 * swipes with a finger (native scrolling with snap points, see `.hang-photos`
 * in globals.css). On wide screens they are stacked and cross-fade.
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
  const count = images.length;
  /** The photo the controls point at. */
  const [mainIdx, setMainIdx] = useState(0);
  /** The photo on show. It follows `mainIdx` as soon as that photo has loaded. */
  const [shownIdx, setShownIdx] = useState(0);
  /** Photos that are in the page (being fetched or already there). */
  const [mounted, setMounted] = useState<readonly number[]>([0]);
  const loaded = useRef(new Set<number>());
  const wanted = useRef(0);
  /** Set once the visitor has swiped: from then on the rest of the photos are fetched one by one. */
  const browsing = useRef(false);
  const pieceRef = useRef<HTMLDivElement>(null);
  const photoRef = useRef<HTMLDivElement>(null);

  const safeIdx = count > 0 ? Math.min(mainIdx, count - 1) : 0;
  const safeShown = count > 0 ? Math.min(shownIdx, count - 1) : 0;

  const mount = useCallback(
    (...wantedIdx: number[]) => {
      if (count === 0) return;
      setMounted((prev) => {
        const next = wantedIdx.map((i) => ((i % count) + count) % count).filter((i) => !prev.includes(i));
        return next.length > 0 ? [...prev, ...new Set(next)] : prev;
      });
    },
    [count]
  );

  /** The photos to have ready around `idx` in the swipe strip, which does not wrap round. */
  const around = useCallback(
    (idx: number) => [idx - 1, idx, idx + 1, idx + AHEAD].filter((i) => i >= 0 && i < count),
    [count]
  );

  /** True while the photos are laid out as a swipe strip (phones and tablets). */
  const isStrip = useCallback(() => {
    const el = photoRef.current;
    return !!el && el.scrollWidth > el.clientWidth + 1;
  }, []);

  const show = useCallback(
    (next: number) => {
      if (count <= 1) return;
      const idx = ((next % count) + count) % count;
      wanted.current = idx;
      setMainIdx(idx);
      if (isStrip()) {
        // The strip does the moving; the observer below follows it.
        const el = photoRef.current!;
        mount(...around(idx));
        el.scrollTo({
          left: idx * el.clientWidth,
          behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        });
        return;
      }
      // The one asked for, and its neighbour on the far side for the next turn.
      mount(idx, idx + 1);
      if (loaded.current.has(idx)) setShownIdx(idx);
      // The hanger settles after the piece is turned.
      const el = pieceRef.current;
      if (el && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        el.dataset.swing = 'false';
        void el.offsetWidth;
        el.dataset.swing = 'true';
      }
    },
    [count, mount, isStrip, around]
  );

  // Follow the finger, but only once it has let go. While the strip is moving the
  // page does nothing at all: the observer just notes which photo fills the frame,
  // and the counter, the buttons and the next downloads are brought up to date
  // when the strip comes to rest.
  useEffect(() => {
    const frame = photoRef.current;
    if (!frame || count <= 1) return;
    let pending = -1;
    let timer = 0;
    const settle = () => {
      window.clearTimeout(timer);
      if (pending < 0 || !isStrip()) return;
      const idx = pending;
      pending = -1;
      wanted.current = idx;
      browsing.current = true;
      setMainIdx(idx);
      setShownIdx(idx);
      mount(...around(idx));
    };
    const io = new IntersectionObserver(
      (entries) => {
        if (!isStrip()) return;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idx = Number((entry.target as HTMLElement).dataset.slide);
          if (Number.isInteger(idx)) pending = idx;
        }
        // Browsers without `scrollend` settle a moment after the last photo crossed over.
        window.clearTimeout(timer);
        timer = window.setTimeout(settle, 'onscrollend' in window ? 400 : 220);
      },
      { root: frame, threshold: 0.6 }
    );
    frame.querySelectorAll<HTMLElement>('[data-slide]').forEach((el) => io.observe(el));
    frame.addEventListener('scrollend', settle);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      frame.removeEventListener('scrollend', settle);
    };
  }, [count, mount, isStrip, around]);

  const onPhotoLoad = useCallback(
    (i: number) => {
      loaded.current.add(i);
      if (wanted.current === i) setShownIdx(i);
      if (!isStrip()) {
        // With the first photo in, fetch the second so the first turn is instant.
        if (i === 0) mount(1);
        return;
      }
      // Swipe strip: two photos are kept ready from the start. Once the visitor has
      // swiped, each photo that arrives asks for the next one still missing, so the
      // whole set comes in one at a time and no swipe has to wait for a download.
      if (i === 0) mount(...around(0));
      if (browsing.current) {
        setMounted((prev) => {
          for (let n = 0; n < count; n++) if (!prev.includes(n)) return [...prev, n];
          return prev;
        });
      }
    },
    [mount, isStrip, around, count]
  );

  // A photo that fails must not hold the gallery on the previous one. Listened for
  // on the frame (error events do not bubble, hence capture) rather than through
  // next/image's onError prop, which makes it assign every src again on mount.
  useEffect(() => {
    const frame = photoRef.current;
    if (!frame) return;
    const onError = (e: Event) => {
      const idx = Number((e.target as HTMLElement | null)?.dataset?.photoIndex);
      if (Number.isInteger(idx)) onPhotoLoad(idx);
    };
    frame.addEventListener('error', onError, true);
    return () => frame.removeEventListener('error', onError, true);
  }, [onPhotoLoad]);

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
          ref={photoRef}
          className="rail-photo hang-photos"
          style={{ viewTransitionName: `product-img-${productId}` }}
        >
          {count === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-(--tn-fg-3) text-sm">
              Chưa có ảnh sản phẩm
            </div>
          ) : (
            images.map((img, i) => (
              <div
                key={`${productId}-${img}-${i}`}
                className="hang-slide"
                data-slide={i}
                data-shown={safeShown === i}
                aria-hidden={i !== safeShown}
              >
                {mounted.includes(i) ? (
                  <Image
                    src={img}
                    alt={i === safeShown ? title : ''}
                    fill
                    preload={i === 0}
                    fetchPriority={i === 0 ? 'high' : undefined}
                    loading={i === 0 ? undefined : 'eager'}
                    sizes={GALLERY_SIZES}
                    data-photo-index={i}
                    onLoad={(e) => {
                      e.currentTarget.dataset.in = 'true';
                      onPhotoLoad(i);
                    }}
                    draggable={false}
                    className="object-cover select-none"
                  />
                ) : null}
              </div>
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

          {count <= MAX_PILLS ? (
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
          ) : null}

          <p
            className={cn(
              'text-eyebrow text-(--tn-fg-3) tabular-nums',
              count <= MAX_PILLS && 'hidden sm:block'
            )}
            aria-live="polite"
          >
            {pad(safeIdx + 1)} / {pad(count)}
          </p>
        </div>
      ) : null}
    </div>
  );
}
