'use client';

import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react';

/**
 * Brings a block in the first time it scrolls into view. The motion itself is
 * CSS (see `[data-reveal]` in globals.css); this only flips the attribute.
 * One observer is shared by every instance on the page.
 */

type Listener = () => void;
const listeners = new WeakMap<Element, Listener>();
let shared: IntersectionObserver | null = null;

function observe(el: Element, onEnter: Listener) {
  if (!shared) {
    shared = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          listeners.get(entry.target)?.();
          listeners.delete(entry.target);
          shared?.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0 }
    );
  }
  listeners.set(el, onEnter);
  shared.observe(el);
  return () => {
    listeners.delete(el);
    shared?.unobserve(el);
  };
}

export interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Milliseconds to wait after entering the viewport, for staggered groups. */
  delay?: number;
  /** `rise` slides up and fades, `wipe` uncovers an image from the bottom edge. */
  kind?: 'rise' | 'wipe';
}

export default function Reveal({ children, className, delay = 0, kind = 'rise' }: Readonly<RevealProps>) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    return observe(el, () => {
      el.dataset.reveal = 'in';
    });
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      data-reveal="out"
      data-reveal-kind={kind}
      style={delay ? ({ '--reveal-delay': `${delay}ms` } as CSSProperties) : undefined}
    >
      {children}
    </div>
  );
}
