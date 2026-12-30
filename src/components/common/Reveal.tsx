'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/**
 * Brings a block in the first time it scrolls into view. The motion itself is
 * CSS (see `[data-reveal]` in globals.css); this only sets the attribute.
 *
 * The server renders the block plainly visible. Once the page is interactive,
 * a block that is still below the fold is armed (`data-reveal="out"`) and
 * plays as it scrolls in; a block already on screen, or above it, is left
 * alone. So nothing a visitor can see waits for scripts, and nothing flashes
 * out of view. One observer is shared by every instance on the page.
 */

/** Longest transition in the `[data-reveal]` rules, plus a margin. */
const SETTLE_MS = 1300;

type Handler = (entry: IntersectionObserverEntry) => void;
const handlers = new WeakMap<Element, Handler>();
let shared: IntersectionObserver | null = null;

function observe(el: Element, handler: Handler) {
  shared ??= new IntersectionObserver(
    (entries) => {
      for (const entry of entries) handlers.get(entry.target)?.(entry);
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0 }
  );
  handlers.set(el, handler);
  shared.observe(el);
  return () => {
    handlers.delete(el);
    shared?.unobserve(el);
  };
}

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Milliseconds to wait after entering the viewport, for staggered groups. */
  delay?: number;
  /** `rise` slides up and fades, `wipe` uncovers the block from its bottom edge. */
  kind?: 'rise' | 'wipe';
}

export default function Reveal({ children, className, delay = 0, kind = 'rise' }: Readonly<RevealProps>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let armed = false;
    let settle: number | undefined;
    const stop = observe(el, (entry) => {
      if (!armed) {
        // First report from the observer: where the block is right now.
        const belowFold = !entry.isIntersecting && entry.boundingClientRect.top >= window.innerHeight;
        if (!belowFold) {
          stop();
          return;
        }
        armed = true;
        el.dataset.reveal = 'out';
        return;
      }
      if (!entry.isIntersecting) return;
      stop();
      el.dataset.reveal = 'in';
      // Back to a plain block once the motion is over: no lingering transition,
      // and the wipe's clipping frame no longer cuts focus rings.
      settle = window.setTimeout(() => el.removeAttribute('data-reveal'), delay + SETTLE_MS);
    });

    return () => {
      stop();
      window.clearTimeout(settle);
      el.removeAttribute('data-reveal');
    };
  }, [delay]);

  return (
    <div
      ref={ref}
      className={className}
      data-reveal-kind={kind}
      style={delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined}
    >
      {kind === 'wipe' ? (
        <div className="tn-wipe-frame">
          <div className="tn-wipe">{children}</div>
        </div>
      ) : (
        children
      )}
    </div>
  );
}
