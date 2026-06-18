'use client';

import { cn } from '@/lib/utils';

export interface ClickablePreviewImageProps {
  src: string;
  alt: string;
  onPreview: () => void;
  className?: string;
  fill?: boolean;
}

export function ClickablePreviewImage({
  src,
  alt,
  onPreview,
  className,
  fill,
}: Readonly<ClickablePreviewImageProps>) {
  return (
    <button
      type="button"
      onClick={onPreview}
      className={cn(
        'group relative cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tn-accent)]',
        fill ? 'absolute inset-0 w-full h-full' : 'block',
        className
      )}
      aria-label={`Xem ảnh phóng to: ${alt}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt={alt}
        className={cn(
          'object-cover transition-opacity group-hover:opacity-95',
          fill ? 'w-full h-full' : 'w-full h-full'
        )}
      />
      <span className="pointer-events-none absolute bottom-2 right-2 px-1.5 py-0.5 text-[9px] uppercase tracking-wider bg-black/50 text-white/90 opacity-0 group-hover:opacity-100 transition-opacity">
        Phóng to
      </span>
    </button>
  );
}
