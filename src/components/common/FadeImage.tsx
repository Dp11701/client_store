'use client';

import { useEffect, useRef } from 'react';
import Image, { type ImageProps } from 'next/image';
import { cn } from '@/lib/utils';

/**
 * next/image that fades in when it finishes loading late, instead of popping
 * onto the page. A photo that has already arrived by the time the page is
 * interactive is never hidden: only one that is still loading at that moment
 * is marked `data-pending`, and it fades in when it lands.
 *
 * The fade and the hover zoom live in `.tn-img` (globals.css), so do not add
 * Tailwind transition utilities to the same element.
 */
export default function FadeImage({ className, onLoad, alt, src, ...props }: Readonly<ImageProps>) {
  const ref = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = ref.current;
    if (!img || img.complete) return;
    img.dataset.pending = 'true';
    // A photo that fails must not stay invisible: show its alt text instead.
    // (Listened for here rather than through next/image's onError prop, which
    // makes it assign the src again on every mount.)
    const clear = () => img.removeAttribute('data-pending');
    img.addEventListener('error', clear);
    return () => {
      img.removeEventListener('error', clear);
      clear();
    };
  }, [src]);

  return (
    <Image
      {...props}
      ref={ref}
      src={src}
      alt={alt}
      className={cn('tn-img', className)}
      onLoad={(e) => {
        ref.current?.removeAttribute('data-pending');
        onLoad?.(e);
      }}
    />
  );
}
