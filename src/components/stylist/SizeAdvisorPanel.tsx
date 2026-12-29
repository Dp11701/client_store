'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Badge from '@/components/ui/Badge';
import type { Product } from '@/types';
import {
  createStylistJob,
  pollStylistJob,
  requestSizeRecommendation,
} from '@/lib/stylist/api';
import type { SizeRecommendation, StylistJobStatus } from '@/lib/stylist/types';
import { normalizeMediaUrl } from '@/lib/media-url';
import { StylistPhotoUpload, isPhotoUploadReady } from '@/components/stylist/StylistPhotoUpload';
import { ClickablePreviewImage } from '@/components/stylist/ClickablePreviewImage';
import { ImagePreviewLightbox } from '@/components/stylist/ImagePreviewLightbox';
import {
  EMPTY_MEASUREMENTS,
  isMeasurementsComplete,
  MEASUREMENT_FIELDS,
  parseMeasurements,
  type BodyMeasurements,
} from '@/lib/stylist/measurements';
import { cn } from '@/lib/utils';

const STEPS = [
  { id: 1, title: 'Bắt đầu', short: 'Bắt đầu' },
  { id: 2, title: 'Số đo', short: 'Số đo' },
  { id: 3, title: 'Ảnh', short: 'Ảnh' },
  { id: 4, title: 'Kết quả', short: 'Kết quả' },
] as const;

const CONFIDENCE_LABEL = {
  high: 'Rất phù hợp',
  medium: 'Khá phù hợp',
  low: 'Tham khảo',
} as const;

export type StylistIntent = 'size' | 'tryon';

export interface SizeAdvisorPanelProps {
  product: Product;
  open: boolean;
  intent?: StylistIntent;
  onClose: () => void;
  onSelectSize?: (size: string) => void;
}

function fitPercent(result: SizeRecommendation): number {
  const base = { high: 96, medium: 90, low: 82 }[result.confidence];
  const bump = Math.min(2, Math.round(result.scoreGap));
  return Math.min(99, Math.max(75, base + bump));
}

export function SizeAdvisorPanel({
  product,
  open,
  intent = 'size',
  onClose,
  onSelectSize,
}: Readonly<SizeAdvisorPanelProps>) {
  const [step, setStep] = useState(1);
  const [measurements, setMeasurements] = useState<BodyMeasurements>(EMPTY_MEASUREMENTS);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [jobProgress, setJobProgress] = useState(0);
  const [jobMessage, setJobMessage] = useState('');
  const [jobStatus, setJobStatus] = useState<StylistJobStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SizeRecommendation | null>(null);
  const [previewImage, setPreviewImage] = useState<{
    src: string;
    alt: string;
    caption?: string;
  } | null>(null);
  const pollCancelledRef = useRef(false);

  const reset = useCallback(() => {
    pollCancelledRef.current = true;
    setStep(1);
    setMeasurements(EMPTY_MEASUREMENTS);
    setPhotoUrl(null);
    setPhotoUploading(false);
    setConsent(false);
    setLoading(false);
    setJobProgress(0);
    setJobMessage('');
    setJobStatus(null);
    setError(null);
    setResult(null);
    setPreviewImage(null);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || loading) return;
      if (previewImage) {
        setPreviewImage(null);
        return;
      }
      onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose, loading, previewImage]);

  useEffect(() => {
    if (!open) {
      reset();
      return;
    }
    pollCancelledRef.current = false;
    setStep(intent === 'tryon' ? 3 : 1);
  }, [open, intent, reset]);

  async function fetchRecommendation() {
    if (!isMeasurementsComplete(measurements)) {
      setError('Vui lòng nhập đủ số đo trước khi nhận tư vấn.');
      setStep(2);
      return;
    }

    if (!isPhotoUploadReady(photoUrl, photoUploading)) {
      setError('Ảnh đang upload — vui lòng đợi hoàn tất.');
      return;
    }

    setLoading(true);
    setError(null);
    setStep(4);
    setResult(null);
    setJobProgress(5);
    setJobMessage('Đang khởi tạo…');
    pollCancelledRef.current = false;

    if (photoUrl) {
      const job = await createStylistJob({
        productId: product.id,
        productSlug: product.slug,
        userPhotoUrl: photoUrl,
        measurements,
      });

      if (!job.ok) {
        setLoading(false);
        setError(job.error);
        setStep(3);
        return;
      }

      const polled = await pollStylistJob(job.jobId, (tick) => {
        if (pollCancelledRef.current) return;
        setJobProgress(tick.progress);
        setJobMessage(tick.message);
        setJobStatus(tick.status);
      });

      setLoading(false);

      if (pollCancelledRef.current) return;

      if (!polled.ok) {
        setError(polled.error);
        return;
      }

      setResult(polled.data);
      return;
    }

    const response = await requestSizeRecommendation({
      productId: product.id,
      productSlug: product.slug,
      measurements,
    });
    setLoading(false);

    if (!response.ok) {
      setError(response.error);
      setStep(3);
      return;
    }

    setResult(response.data);
  }

  function handleNext() {
    if (step === 3) {
      void fetchRecommendation();
      return;
    }
    if (step < 4) setStep(step + 1);
  }

  function handleBack() {
    if (loading) return;
    if (step > 1) setStep(step - 1);
  }

  if (!open) return null;

  const canProceedStep2 = isMeasurementsComplete(measurements);
  const canProceedStep3 = consent && isPhotoUploadReady(photoUrl, photoUploading);
  const tryOnFocus = intent === 'tryon';

  const generatedImageUrl = result?.generatedImageUrl
    ? normalizeMediaUrl(result.generatedImageUrl)
    : null;
  const userImageUrl = (result?.userPhotoUrl ?? photoUrl)
    ? normalizeMediaUrl(result?.userPhotoUrl ?? photoUrl ?? '')
    : null;
  const isGeneratingImage =
    loading &&
    Boolean(photoUrl) &&
    !generatedImageUrl &&
    (jobStatus === 'generating_image' ||
      jobStatus === 'consulting_ai' ||
      jobStatus === 'processing_size' ||
      jobStatus === 'queued');

  return (
    <div
      className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="size-advisor-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/50 backdrop-blur-[3px]"
        aria-label="Đóng"
        onClick={() => !loading && onClose()}
      />

      <div className="relative w-full sm:max-w-xl max-h-[92vh] sm:max-h-[88vh] flex flex-col bg-[var(--tn-bg-page)] border border-[var(--tn-border)] shadow-2xl sm:rounded-[var(--tn-radius-lg)] overflow-hidden">
        <header className="relative shrink-0 px-5 py-5 bg-[#131313] text-white overflow-hidden">
          <div
            className="pointer-events-none absolute -top-10 right-0 h-32 w-32 rounded-full opacity-90"
            style={{
              background: 'radial-gradient(circle, rgba(201, 168, 126, 0.35) 0%, transparent 70%)',
            }}
            aria-hidden
          />
          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-[var(--tn-accent)] mb-1.5">
                Stylist AI riêng
              </p>
              <h2 id="size-advisor-title" className="font-display italic text-[24px] leading-tight">
                {tryOnFocus ? 'Xem thử với sản phẩm mẫu' : 'Tư vấn size & thử đồ'}
              </h2>
              <p className="text-[12px] text-white/65 mt-1 line-clamp-1">{product.title}</p>
            </div>
            <button
              type="button"
              onClick={() => !loading && onClose()}
              className="w-8 h-8 flex items-center justify-center text-white/60 hover:text-white"
              aria-label="Đóng"
              disabled={loading}
            >
              ✕
            </button>
          </div>
        </header>

        <nav className="flex gap-1 px-5 py-3 border-b border-[var(--tn-border)] shrink-0 overflow-x-auto bg-[var(--tn-bg-surface)]">
          {STEPS.map((s) => (
            <div
              key={s.id}
              className={cn(
                'flex-1 min-w-[64px] text-center py-1.5 text-[10px] uppercase tracking-wider rounded-sm',
                step === s.id
                  ? 'bg-[#131313] text-white font-medium'
                  : step > s.id
                    ? 'bg-[var(--tn-bg-elevated)] text-[var(--tn-fg-2)]'
                    : 'text-[var(--tn-fg-3)]'
              )}
            >
              {s.short}
            </div>
          ))}
        </nav>

        <div className="flex-1 overflow-y-auto px-5 py-5">
          {step === 1 && (
            <div className="space-y-5">
              <p className="text-[14px] text-[var(--tn-fg-2)] leading-relaxed">
                Phân vân chọn size? Stylist AI giúp bạn chọn size và xem ảnh tham khảo với sản phẩm mẫu cho{' '}
                <strong className="text-[var(--tn-fg-1)]">{product.title}</strong>.
              </p>
              <ol className="space-y-3">
                {[
                  'Nhập số đo cơ thể (cm)',
                  'Tải ảnh tuỳ chọn — ghép với sản phẩm mẫu để tham khảo',
                  'Phân tích số đo & gợi ý size phù hợp',
                ].map((text, index) => (
                  <li key={text} className="flex items-start gap-3 text-[13px] text-[var(--tn-fg-2)]">
                    <span className="flex-shrink-0 w-6 h-6 flex items-center justify-center rounded-full bg-[#131313] text-[11px] font-semibold text-[var(--tn-accent)]">
                      {index + 1}
                    </span>
                    {text}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <p className="text-[13px] text-[var(--tn-fg-3)]">
                Đo tại vị trí lớn nhất, đơn vị centimet (cm).
              </p>
              <div className="grid grid-cols-2 gap-4">
                {MEASUREMENT_FIELDS.map((field) => (
                  <label key={field.key} className="block">
                    <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--tn-fg-3)]">
                      {field.label} ({field.unit})
                    </span>
                    <Input
                      type="number"
                      min={field.min}
                      max={field.max}
                      className="mt-1.5"
                      value={measurements[field.key] || ''}
                      onChange={(e) =>
                        setMeasurements((m) =>
                          parseMeasurements({ ...m, [field.key]: Number(e.target.value) })
                        )
                      }
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              {tryOnFocus && (
                <div className="rounded-sm border border-[var(--tn-accent)]/40 bg-[var(--tn-accent-soft)]/40 px-3 py-2.5 text-[12px] text-[var(--tn-fg-2)]">
                  Ảnh được tải lên an toàn và ghép với sản phẩm mẫu để bạn xem tham khảo trong vài chục giây.
                </div>
              )}
              <p className="text-[13px] text-[var(--tn-fg-2)]">
                Kéo thả hoặc chọn ảnh toàn thân (tuỳ chọn). Bấm vào ảnh để xem phóng to.
              </p>
              <StylistPhotoUpload
                value={photoUrl}
                onChange={setPhotoUrl}
                onUploadingChange={setPhotoUploading}
                disabled={loading}
                onPreview={(url) =>
                  setPreviewImage({ src: url, alt: 'Ảnh của bạn', caption: 'Ảnh bạn gửi để tham khảo size' })
                }
              />
                  {!isMeasurementsComplete(measurements) && (
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="text-[12px] text-[var(--tn-primary)] underline underline-offset-2"
                    >
                      Chưa nhập số đo? Quay lại bước số đo
                    </button>
                  )}
                  <label className="flex items-start gap-2 text-[12px] text-[var(--tn-fg-2)]">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => setConsent(e.target.checked)}
                      className="mt-0.5"
                    />
                    Tôi đồng ý gửi số đo{photoUrl ? ' và ảnh' : ''} để nhận tư vấn size. Dữ liệu chỉ dùng
                    cho phiên tư vấn này.
                  </label>
                  {error && (
                    <p className="text-[13px] text-red-600 bg-red-50 border border-red-100 p-3 rounded-sm">
                      {error}
                    </p>
                  )}
            </div>
          )}

          {step === 4 && (
            <div className="space-y-5">
              {loading && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[12px] text-[var(--tn-fg-2)]">
                    <span>{jobMessage || 'Đang xử lý…'}</span>
                    <span>{jobProgress}%</span>
                  </div>
                  <div className="h-1.5 bg-[var(--tn-border)] rounded-pill overflow-hidden">
                    <div
                      className="h-full bg-[var(--tn-accent)] transition-all duration-500"
                      style={{ width: `${Math.max(jobProgress, 5)}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="rounded-sm border border-[var(--tn-border)] bg-[var(--tn-bg-elevated)] overflow-hidden">
                  <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--tn-fg-3)] px-3 py-2 border-b border-[var(--tn-border)]">
                    Ảnh tham khảo
                  </p>
                  <div className="relative aspect-[3/4] bg-[#131313]/5">
                    {generatedImageUrl ? (
                      <ClickablePreviewImage
                        src={generatedImageUrl}
                        alt="Ảnh tham khảo với sản phẩm mẫu"
                        fill
                        onPreview={() =>
                          setPreviewImage({
                            src: generatedImageUrl,
                            alt: 'Ảnh tham khảo với sản phẩm mẫu',
                            caption:
                              'Ảnh tham khảo thực tế — ghép ảnh của bạn với sản phẩm mẫu Thiên Nga. Kết quả mang tính minh hoạ, không thay thế thử đồ thật.',
                          })
                        }
                      />
                    ) : userImageUrl ? (
                      <>
                        <ClickablePreviewImage
                          src={userImageUrl}
                          alt="Ảnh của bạn"
                          fill
                          onPreview={() =>
                            setPreviewImage({
                              src: userImageUrl,
                              alt: 'Ảnh của bạn',
                              caption: 'Ảnh bạn gửi — dùng để tham khảo size và ghép với sản phẩm mẫu.',
                            })
                          }
                        />
                        {isGeneratingImage && (
                          <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center gap-3 p-4 text-center pointer-events-none">
                            <div className="w-10 h-10 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                            <p className="text-[12px] text-white leading-relaxed">
                              {jobMessage || 'Đang tạo ảnh tham khảo với sản phẩm mẫu…'}
                            </p>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-[var(--tn-fg-3)] p-4 text-center">
                        <span className="text-3xl opacity-40" aria-hidden>
                          ✦
                        </span>
                        <p className="text-[12px] leading-relaxed">Chưa có ảnh tham khảo.</p>
                      </div>
                    )}
                    <div className="pointer-events-none absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/55 to-transparent px-3 py-2">
                      <p className="text-[10px] text-white/90 uppercase tracking-wider">
                        {generatedImageUrl
                          ? 'Tham khảo với sản phẩm mẫu'
                          : userImageUrl
                            ? 'Ảnh của bạn'
                            : 'Đang xử lý'}
                      </p>
                    </div>
                  </div>
                  {userImageUrl && result && !result.tryOnImageGenerated && !isGeneratingImage && (
                    <p className="px-3 py-2 text-[11px] text-[var(--tn-fg-3)] border-t border-[var(--tn-border)] leading-relaxed">
                      Ảnh tham khảo chưa sẵn sàng — đang hiển thị ảnh bạn gửi. Gợi ý size vẫn dựa trên số đo
                      và bảng size Thiên Nga.
                    </p>
                  )}
                </div>

                <div className="flex flex-col justify-center text-center sm:text-left rounded-sm border border-[var(--tn-border)] p-4 bg-[var(--tn-bg-surface)]">
                  {result ? (
                    <>
                      <p className="text-[10px] font-medium uppercase tracking-[0.16em] text-[var(--tn-fg-3)] mb-2">
                        Size gợi ý
                      </p>
                      <p className="font-display italic text-[52px] text-[var(--tn-primary)] leading-none">
                        {result.recommendedSize}
                      </p>
                      <p className="text-[13px] font-medium text-[var(--tn-success)] mt-2">
                        Vừa vặn {fitPercent(result)}%
                      </p>
                      <div className="flex items-center justify-center sm:justify-start gap-2 mt-3 flex-wrap">
                        <Badge variant={result.confidence === 'high' ? 'success' : 'dark'}>
                          {CONFIDENCE_LABEL[result.confidence]}
                        </Badge>
                        {result.aiEnabled && (
                          <Badge variant="gold" className="!text-[9px]">
                            Tư vấn thông minh
                          </Badge>
                        )}
                        {!result.recommendedInStock && (
                          <Badge variant="dark" className="!text-[9px]">
                            Hết hàng size này
                          </Badge>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="py-8 flex flex-col items-center gap-3 text-[var(--tn-fg-3)]">
                      <div className="w-8 h-8 border-2 border-[var(--tn-border)] border-t-[var(--tn-fg-2)] rounded-full animate-spin" />
                      <p className="text-[12px]">Đang tính size gợi ý…</p>
                    </div>
                  )}
                </div>
              </div>

              {result && (
                <>
                  <p className="text-[14px] text-[var(--tn-fg-2)] leading-relaxed">{result.advice}</p>

                  {result.alternateSize && (
                    <p className="text-[13px] text-[var(--tn-fg-3)]">
                      Size thay thế:{' '}
                      <strong className="text-[var(--tn-fg-1)]">{result.alternateSize}</strong>
                    </p>
                  )}

                  <p className="text-[11px] text-[var(--tn-fg-3)] border-t border-[var(--tn-border)] pt-3">
                    {result.disclaimer}
                  </p>

                  {onSelectSize && result.recommendedInStock && (
                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      className="w-full"
                      onClick={() => {
                        onSelectSize(result.recommendedSize);
                        onClose();
                      }}
                    >
                      Chọn size {result.recommendedSize} & mua tự tin
                    </Button>
                  )}
                </>
              )}

              {error && (
                <p className="text-[13px] text-red-600 bg-red-50 border border-red-100 p-3 rounded-sm">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>

        <footer className="flex items-center justify-between gap-3 px-5 py-4 border-t border-[var(--tn-border)] shrink-0 bg-[var(--tn-bg-page)]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={step === 1 ? onClose : handleBack}
            disabled={loading}
          >
            {step === 1 ? 'Đóng' : 'Quay lại'}
          </Button>
          {step < 4 ? (
            <Button
              type="button"
              variant="primary"
              size="sm"
              disabled={
                loading ||
                (step === 2 && !canProceedStep2) ||
                (step === 3 && !canProceedStep3)
              }
              onClick={handleNext}
            >
              {step === 3 ? (loading ? 'Đang xử lý…' : 'Nhận tư vấn') : 'Tiếp tục'}
            </Button>
          ) : (
            <Button type="button" variant="primary" size="sm" onClick={onClose} disabled={loading}>
              {loading ? 'Đang xử lý…' : 'Đóng'}
            </Button>
          )}
        </footer>
      </div>

      {previewImage && (
        <ImagePreviewLightbox
          src={previewImage.src}
          alt={previewImage.alt}
          caption={previewImage.caption}
          onClose={() => setPreviewImage(null)}
        />
      )}
    </div>
  );
}
