'use client';

import Image, { type ImageProps } from 'next/image';
import { cn } from '@/lib/utils';

/**
 * next/image that fades in once decoded instead of popping onto the page.
 * The fade and the hover zoom live in `.tn-img` (globals.css), so do not add
 * Tailwind transition utilities to the same element.
 */
export default function FadeImage({ className, onLoad, alt, ...props }: Readonly<ImageProps>) {
  return (
    <Image
      {...props}
      alt={alt}
      className={cn('tn-img', className)}
      onLoad={(e) => {
        const img = (e.currentTarget ?? e.target) as HTMLImageElement | null;
        if (img) img.dataset.loaded = 'true';
        onLoad?.(e);
      }}
    />
  );
}
