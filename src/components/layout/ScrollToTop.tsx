'use client';

import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

/** How far down an ordinary page the button appears. */
const OFFSET_PX = 480;

/**
 * Button back to the top, shown once the page is scrolled well down.
 *
 * It watches a marker with an IntersectionObserver rather than listening to
 * scroll, so nothing runs while the page is moving. On the home page the rail
 * owns the first stretch of scroll, so the button waits until the rail's
 * bottom edge is in the top 40% of the screen.
 */
export default function ScrollToTop() {
  const pathname = usePathname();
  const marker = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const rail = document.querySelector<HTMLElement>('.rail-scroll');
    const target = rail ?? marker.current;
    if (!target) return;

    const io = new IntersectionObserver(
      ([entry]) => {
        // Out of view and above it: the page has scrolled past the target.
        setVisible(!entry.isIntersecting && entry.boundingClientRect.top < 0);
      },
      rail ? { rootMargin: '-40% 0px 0px 0px' } : undefined
    );
    io.observe(target);
    return () => io.disconnect();
  }, [pathname]);

  return (
    <>
      <span
        ref={marker}
        aria-hidden
        className="pointer-events-none absolute left-0 h-px w-px"
        style={{ top: OFFSET_PX }}
      />
      {visible ? (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'auto' })}
          aria-label="Cuộn lên đầu trang"
          className="fixed bottom-20 md:bottom-8 right-4 md:right-8 z-30
                     w-11 h-11 rounded-circle
                     bg-[var(--tn-fg-1)] text-white shadow-[0_4px_20px_rgba(19,19,19,0.2)]
                     flex items-center justify-center
                     hover:bg-[var(--tn-primary-hover)] transition-colors duration-fast
                     tn-fade-in"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 15l7-7 7 7" />
          </svg>
        </button>
      ) : null}
    </>
  );
}
