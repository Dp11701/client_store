'use client';

import { memo, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight } from 'lucide-react';
import type { Product } from '@/types';
import { formatVND } from '@/lib/utils';
import { resolveProductImageUrl } from '@/lib/product';
import studioWall from '@/assets/home/studio-wall-baked.webp';

/**
 * The home stage: every product hangs from one rail. Page scroll walks the
 * rail (the section is tall, the stage is sticky), so wheel, touch and
 * keyboard all work without hijacking anything. Position comes from
 * IntersectionObserver sentinels, the motion itself is CSS transitions.
 */

const DRAG_THRESHOLD = 48;

/**
 * Photo widths for the browser to pick from. The front piece and the next one
 * are drawn at the full piece width (--pw in globals.css); the rest hang
 * further back at well under two thirds of it, behind a wash of fog, so they
 * load a much smaller file until they come forward.
 */
const SIZES_NEAR = '(max-width: 767px) 64vw, 27vw';
const SIZES_FAR = '(max-width: 767px) 30vw, 14vw';

function pad(n: number) {
  return String(n).padStart(2, '0');
}

/** Hanger drawn in a 200x44 box: hook curls over the rail, arms reach the piece. */
export function Hanger({ cutout = false }: Readonly<{ cutout?: boolean }>) {
  const reach = cutout ? 58 : 8;
  return (
    <svg className="rail-hanger" viewBox="0 0 200 44" fill="none" aria-hidden>
      <path
        d={`M100 24 V16 a6.5 6.5 0 1 0 -6.5 -6.5 M${reach} 43 L100 24 L${200 - reach} 43`}
        stroke="currentColor"
        strokeWidth={1.4}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/**
 * One piece on the rail. Where it hangs is worked out in CSS from `--i` and the
 * stage's `--rail-index`, so a step re-renders only the pieces whose role
 * changes (the one leaving the front, the one arriving), not all of them.
 */
const RailPiece = memo(function RailPiece({
  product: p,
  i,
  front,
  near,
  passed,
  sharp,
  onBringForward,
}: Readonly<{
  product: Product;
  i: number;
  front: boolean;
  near: boolean;
  passed: boolean;
  /** Load the full-size photo (the piece is at, or about to reach, the front). */
  sharp: boolean;
  onBringForward: (i: number) => void;
}>) {
  const cutout = Boolean(p.tryOnImage);
  const src = resolveProductImageUrl(p.tryOnImage || p.image);
  return (
    <Link
      href={`/san-pham/${p.slug}`}
      className="rail-piece"
      style={{ '--i': i } as CSSProperties}
      data-front={front}
      data-near={near}
      data-passed={passed}
      data-cutout={cutout}
      draggable={false}
      tabIndex={passed ? -1 : 0}
      aria-label={front ? `Xem ${p.title}` : `Đưa ${p.title} ra trước`}
      aria-current={front ? 'true' : undefined}
      onClick={(e) => {
        if (front) return;
        e.preventDefault();
        onBringForward(i);
      }}
    >
      {/* Swings once on its hook when the piece reaches the front. */}
      <div className="rail-swing">
        <Hanger cutout={cutout} />
        <div
          className="rail-photo"
          style={front ? { viewTransitionName: `product-img-${p.id}` } : undefined}
        >
          {src ? (
            <Image
              src={src}
              alt=""
              fill
              draggable={false}
              loading={i < 2 ? 'eager' : 'lazy'}
              fetchPriority={i === 0 ? 'high' : undefined}
              sizes={sharp ? SIZES_NEAR : SIZES_FAR}
              className={cutout ? 'object-contain select-none' : 'object-cover select-none'}
            />
          ) : null}
          <div className="rail-fog" />
        </div>
      </div>
    </Link>
  );
});

export interface RailStageProps {
  products: Product[];
}

export default function RailStage({ products }: Readonly<RailStageProps>) {
  const sectionRef = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  // Furthest piece reached so far: a photo that has been loaded sharp stays sharp.
  const [reached, setReached] = useState(0);
  const indexRef = useRef(0);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const count = products.length;

  useEffect(() => {
    indexRef.current = index;
  }, [index]);

  // Which sentinel sits on the viewport's centre line decides the front piece.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const sentinels = section.querySelectorAll<HTMLElement>('[data-rail-sentinel]');
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const next = Number((entry.target as HTMLElement).dataset.railSentinel);
            setIndex(next);
            setReached((prev) => Math.max(prev, next));
          }
        }
      },
      { rootMargin: '-50% 0px -50% 0px', threshold: 0 }
    );
    sentinels.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [count]);

  const goTo = useCallback(
    (target: number) => {
      const section = sectionRef.current;
      if (!section) return;
      const next = Math.max(0, Math.min(count - 1, target));
      const step = section.querySelector<HTMLElement>('[data-rail-sentinel="1"]')?.offsetHeight ?? 0;
      const header = parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue('--tn-header-h')
      );
      const top = section.getBoundingClientRect().top + window.scrollY - (header || 0) + next * step;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top, behavior: reduce ? 'auto' : 'smooth' });
    },
    [count]
  );

  // Arrow keys walk the rail while the stage is the thing on screen.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      if (rect.bottom < window.innerHeight * 0.5 || rect.top > window.innerHeight * 0.5) return;
      e.preventDefault();
      goTo(indexRef.current + (e.key === 'ArrowRight' ? 1 : -1));
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goTo]);

  function onPointerDown(e: React.PointerEvent) {
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  }
  function onPointerUp(e: React.PointerEvent) {
    const start = drag.current;
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    if (Math.abs(dx) > DRAG_THRESHOLD && Math.abs(dx) > Math.abs(dy) * 1.4) {
      start.moved = true;
      goTo(indexRef.current + (dx < 0 ? 1 : -1));
    }
  }
  function onClickCapture(e: React.MouseEvent) {
    // A drag that walked the rail must not also open the piece under the cursor.
    if (drag.current?.moved) {
      e.preventDefault();
      e.stopPropagation();
    }
    drag.current = null;
  }

  if (count === 0) return null;

  const active = products[Math.min(index, count - 1)];
  const activeColor = active.colors?.[0]?.name;
  const sizes = (active.sizes ?? []).filter((s) => s.available !== false).map((s) => s.size);
  const specs = [
    { label: 'Chất liệu', value: active.material },
    { label: 'Phom', value: active.fit },
    { label: 'Size', value: sizes.join(' / ') },
  ].filter((row) => row.value?.trim());

  return (
    <section
      ref={sectionRef}
      className="rail-scroll"
      style={{ '--rail-count': count, '--rail-index': index } as CSSProperties}
      aria-roledescription="carousel"
      aria-label="Thanh treo: các thiết kế nổi bật"
    >
      {/* Keys near-white pixels to transparent so flat shots hang as garments, not cards. */}
      <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
        <filter id="tn-knockout" colorInterpolationFilters="sRGB" x="0" y="0" width="100%" height="100%">
          <feColorMatrix
            in="SourceGraphic"
            type="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -10 -10 -10 0 29"
            result="keyed"
          />
          <feComposite in="keyed" in2="SourceGraphic" operator="in" />
        </filter>
      </svg>

      <div aria-hidden>
        {products.map((p, i) => (
          <div
            key={p.id}
            className="rail-sentinel"
            data-rail-sentinel={i}
            style={{ '--i': i } as CSSProperties}
          />
        ))}
      </div>

      <div
        className="rail-stage"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => (drag.current = null)}
        onClickCapture={onClickCapture}
      >
        {/* The room the rail hangs in. It drifts a little as the rail is walked. */}
        <div className="rail-backdrop" aria-hidden>
          <Image
            src={studioWall}
            alt=""
            fill
            unoptimized
            preload
            fetchPriority="high"
            draggable={false}
            className="object-cover select-none"
          />
        </div>
        <div className="rail-floor" aria-hidden />

        <div className="rail-scene">
          <div className="rail-world">
            <div className="rail-bar" aria-hidden />
            {products.map((p, i) => {
              const d = i - index;
              return (
                <RailPiece
                  key={p.id}
                  product={p}
                  i={i}
                  front={d === 0}
                  near={d >= 0 && d <= 2}
                  passed={d < 0}
                  sharp={i <= reached + 2}
                  onBringForward={goTo}
                />
              );
            })}
          </div>
        </div>

        <div className="rail-progress text-eyebrow text-(--tn-fg-3)" aria-hidden>
          <span>{pad(index + 1)}</span>
          <span className="rail-progress-track">
            <span className="rail-progress-thumb" />
          </span>
          <span>{pad(count)}</span>
        </div>

        <div className="rail-info" aria-live="polite">
          <div key={active.id} className="tn-fade-in">
            <p className="text-eyebrow text-(--tn-fg-3) mb-3 md:mb-5 max-md:hidden">
              {pad(index + 1)} / {pad(count)}
            </p>
            <h2 className="font-display font-medium text-(--tn-fg-1) text-[30px] leading-[1.12] md:text-[46px] md:leading-[1.08] tracking-[-0.01em] pb-1">
              <span className="max-md:inline md:block">{active.title}</span>{' '}
              {activeColor ? (
                <em className="max-md:inline md:block text-(--tn-fg-2)">màu {activeColor.toLowerCase()}</em>
              ) : null}
            </h2>
            {active.description ? (
              <p className="hidden md:block mt-5 text-[13px] leading-[1.65] text-(--tn-fg-2) line-clamp-3 max-w-[38ch]">
                {active.description}
              </p>
            ) : null}
            {specs.length > 0 ? (
              <dl className="hidden md:grid grid-cols-[84px_1fr] gap-x-4 gap-y-1.5 mt-6 text-eyebrow">
                {specs.map((row) => (
                  <div key={row.label} className="contents">
                    <dt className="text-(--tn-fg-3)">{row.label}</dt>
                    <dd className="text-(--tn-fg-1) normal-case tracking-[0.02em] text-[11.5px] line-clamp-1">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            <div className="flex items-center gap-5 mt-3 md:mt-7">
              <p className="font-mono text-[13px] text-(--tn-fg-1)">
                {formatVND(active.price)}
                {active.originalPrice && active.originalPrice > active.price ? (
                  <span className="ml-2 text-(--tn-fg-3) line-through">
                    {formatVND(active.originalPrice)}
                  </span>
                ) : null}
              </p>
              <Link
                href={`/san-pham/${active.slug}`}
                className="group inline-flex items-center gap-1.5 text-[13px] text-(--tn-fg-1) border-b border-(--tn-fg-1) pb-0.5"
              >
                Xem chi tiết
                <ArrowUpRight
                  className="w-3.5 h-3.5 transition-transform duration-fast group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  strokeWidth={1.5}
                  aria-hidden
                />
              </Link>
            </div>
          </div>
        </div>

        <div className="rail-foot">
          <p className="text-eyebrow text-(--tn-fg-3) min-w-0 truncate">
            <span className="text-(--tn-fg-1)">{active.collection || 'Thiên Nga'}</span>
            <span className="hidden md:inline ml-6">Cuộn để lướt, chạm để chọn</span>
          </p>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => goTo(index - 1)}
              disabled={index === 0}
              aria-label="Thiết kế trước"
              className="w-9 h-9 rounded-circle border border-(--tn-border-strong) flex items-center justify-center text-(--tn-fg-1) transition-colors duration-fast hover:border-(--tn-fg-1) active:scale-[0.96] disabled:opacity-35 disabled:hover:border-(--tn-border-strong)"
            >
              <ArrowLeft className="w-4 h-4" strokeWidth={1.5} aria-hidden />
            </button>
            <span className="text-eyebrow text-(--tn-fg-1) tabular-nums w-[58px] text-center">
              {pad(index + 1)} / {pad(count)}
            </span>
            <button
              type="button"
              onClick={() => goTo(index + 1)}
              disabled={index === count - 1}
              aria-label="Thiết kế tiếp theo"
              className="w-9 h-9 rounded-circle border border-(--tn-border-strong) flex items-center justify-center text-(--tn-fg-1) transition-colors duration-fast hover:border-(--tn-fg-1) active:scale-[0.96] disabled:opacity-35 disabled:hover:border-(--tn-border-strong)"
            >
              <ArrowRight className="w-4 h-4" strokeWidth={1.5} aria-hidden />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
