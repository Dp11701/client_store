'use client';

import React, { useCallback, useRef, useState } from 'react';
import { MAX_UPLOAD_BYTES, uploadImage } from '@/lib/uploads';
import { cn } from '@/lib/utils';

const IMAGE_ACCEPT = 'image/jpeg,image/png,image/webp';

function imageFilesFromDataTransfer(dt: DataTransfer): File[] {
  return Array.from(dt.files).filter(
    (f) => f.type.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name),
  );
}

export interface StylistPhotoUploadProps {
  value: string | null;
  onChange: (url: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
  onPreview?: (url: string) => void;
  disabled?: boolean;
  className?: string;
}

export function StylistPhotoUpload({
  value,
  onChange,
  onUploadingChange,
  onPreview,
  disabled = false,
  className,
}: Readonly<StylistPhotoUploadProps>) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  const dragDepth = useRef(0);
  const [dragOver, setDragOver] = useState(false);

  const displayUrl = value || localPreview;
  const isBusy = uploading || disabled;

  const clearLocalPreview = useCallback(() => {
    setLocalPreview((prev) => {
      if (prev?.startsWith('blob:')) URL.revokeObjectURL(prev);
      return null;
    });
  }, []);

  const uploadOne = useCallback(
    async (file: File) => {
      setError(null);
      setBroken(false);

      if (!file.type.match(/^image\/(jpeg|png|webp)$/i) && !/\.(jpe?g|png|webp)$/i.test(file.name)) {
        setError('Chỉ hỗ trợ ảnh JPG, PNG hoặc WebP.');
        return;
      }
      if (file.size > MAX_UPLOAD_BYTES) {
        setError(`Ảnh tối đa ${MAX_UPLOAD_BYTES / (1024 * 1024)}MB.`);
        return;
      }

      const blobUrl = URL.createObjectURL(file);
      clearLocalPreview();
      setLocalPreview(blobUrl);
      onChange(null);
      setUploading(true);
      onUploadingChange?.(true);

      const result = await uploadImage(file, 'stylist');
      setUploading(false);
      onUploadingChange?.(false);

      if (!result.ok) {
        setError(result.error);
        return;
      }

      URL.revokeObjectURL(blobUrl);
      setLocalPreview(null);
      onChange(result.url);
    },
    [clearLocalPreview, onChange],
  );

  const onFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await uploadOne(file);
  };

  const handleDropFiles = useCallback(
    async (files: File[]) => {
      const file = files[0];
      if (!file) return;
      await uploadOne(file);
    },
    [uploadOne],
  );

  const onDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isBusy) return;
    dragDepth.current += 1;
    setDragOver(true);
  };

  const onDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current = Math.max(0, dragDepth.current - 1);
    if (dragDepth.current === 0) setDragOver(false);
  };

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isBusy) e.dataTransfer.dropEffect = 'copy';
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragDepth.current = 0;
    setDragOver(false);
    if (isBusy) return;
    const files = imageFilesFromDataTransfer(e.dataTransfer);
    if (files.length > 0) void handleDropFiles(files);
  };

  const dropClass = dragOver
    ? 'border-[var(--tn-accent)] bg-[var(--tn-accent-soft)]/50 ring-2 ring-[var(--tn-accent)]/30'
    : 'border-[var(--tn-border-strong)] hover:border-[var(--tn-accent)]';

  return (
    <div className={cn('space-y-2', className)}>
      {displayUrl ? (
        <div
          className={cn(
            'flex flex-col items-center gap-3 rounded-sm p-4 border border-dashed transition-colors bg-[var(--tn-bg-elevated)]',
            dropClass,
            isBusy && 'opacity-90'
          )}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
          <div className="relative w-36 h-44 bg-[var(--tn-accent-soft)] border border-[var(--tn-border)]">
            {broken ? (
              <div className="absolute inset-0 flex items-center justify-center p-2 text-center text-[11px] text-[var(--tn-fg-3)]">
                Đã upload
              </div>
            ) : onPreview && displayUrl ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onPreview(displayUrl);
                }}
                className="group absolute inset-0 w-full h-full cursor-zoom-in focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--tn-accent)]"
                aria-label="Xem ảnh phóng to"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={displayUrl}
                  alt="Ảnh xem trước"
                  className="w-full h-full object-cover group-hover:opacity-95 transition-opacity"
                  onError={() => setBroken(true)}
                />
                <span className="pointer-events-none absolute bottom-1.5 right-1.5 px-1 py-0.5 text-[8px] uppercase tracking-wider bg-black/50 text-white/90 opacity-0 group-hover:opacity-100 transition-opacity">
                  Phóng to
                </span>
              </button>
            ) : (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={displayUrl}
                alt="Ảnh xem trước"
                className="w-full h-full object-cover"
                onError={() => setBroken(true)}
              />
            )}
            {uploading && (
              <div className="absolute inset-0 bg-black/45 flex flex-col items-center justify-center gap-2">
                <div className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span className="text-[11px] text-white">Đang upload…</span>
              </div>
            )}
            {value && !uploading && (
              <span className="absolute top-2 right-2 px-1.5 py-0.5 text-[10px] font-medium bg-[var(--tn-success)] text-white rounded-sm">
                ✓ Đã tải lên
              </span>
            )}
          </div>
          <div className="flex gap-2 flex-wrap justify-center">
            <button
              type="button"
              onClick={() => !isBusy && inputRef.current?.click()}
              disabled={isBusy}
              className="text-[12px] text-[var(--tn-primary)] font-medium disabled:opacity-50"
            >
              {uploading ? 'Đang tải…' : 'Đổi ảnh'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (isBusy) return;
                clearLocalPreview();
                onChange(null);
                setError(null);
                setBroken(false);
              }}
              disabled={isBusy}
              className="text-[12px] text-[var(--tn-fg-3)] hover:text-[var(--tn-fg-1)] disabled:opacity-50"
            >
              Xóa
            </button>
          </div>
        </div>
      ) : (
        <div
          className={cn(
            'flex flex-col items-center justify-center gap-3 border-2 border-dashed rounded-sm p-8 transition-colors bg-[var(--tn-bg-elevated)] cursor-pointer',
            dropClass,
            isBusy && 'cursor-wait opacity-80'
          )}
          onClick={() => !isBusy && inputRef.current?.click()}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDragOver={onDragOver}
          onDrop={onDrop}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!isBusy) inputRef.current?.click();
            }
          }}
        >
          <span className="text-2xl text-[var(--tn-accent)]" aria-hidden>
            {dragOver ? '↓' : '↑'}
          </span>
          <span className="text-[13px] text-[var(--tn-fg-2)] text-center">
            {dragOver ? 'Thả ảnh để upload' : 'Kéo thả ảnh vào đây hoặc bấm để chọn'}
          </span>
          <span className="text-[11px] text-[var(--tn-fg-3)]">JPG, PNG, WebP · tối đa 10MB</span>
        </div>
      )}

      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_ACCEPT}
        className="sr-only"
        onChange={onFileChange}
        disabled={isBusy}
      />

      {error && <p className="text-[12px] text-red-600">{error}</p>}
      {value && !uploading && !error && (
        <p className="text-[11px] text-[var(--tn-success)]">✓ Ảnh đã tải lên — sẵn sàng phân tích</p>
      )}
    </div>
  );
}

export function isPhotoUploadReady(
  photoUrl: string | null,
  uploading: boolean,
): boolean {
  return !uploading;
}
