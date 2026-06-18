'use client';

import { useEffect } from 'react';

export interface ImagePreviewLightboxProps {
  src: string;
  alt: string;
  caption?: string;
  onClose: () => void;
}

export function ImagePreviewLightbox({
  src,
  alt,
  caption,
  onClose,
}: Readonly<ImagePreviewLightboxProps>) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4 sm:p-8"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh phóng to"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/75 backdrop-blur-[2px]"
        aria-label="Đóng"
        onClick={onClose}
      />
      <figure className="relative z-10 max-w-lg w-full max-h-[90vh] flex flex-col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt={alt}
          className="w-full max-h-[80vh] object-contain bg-[#1a1414] border border-white/10"
        />
        {caption && (
          <figcaption className="mt-3 text-center text-[13px] text-white/85 leading-relaxed px-2">
            {caption}
          </figcaption>
        )}
        <button
          type="button"
          onClick={onClose}
          className="absolute -top-10 right-0 text-white/80 hover:text-white text-[13px]"
        >
          Đóng ✕
        </button>
      </figure>
    </div>
  );
}
