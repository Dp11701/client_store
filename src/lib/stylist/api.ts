import type { BodyMeasurements } from './measurements';
import type { SizeRecommendation, StylistJob, StylistStatus } from './types';
import { uploadImage } from '@/lib/uploads';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:8888/api';

export async function fetchStylistStatus(): Promise<StylistStatus | null> {
  try {
    const res = await fetch(`${API_BASE}/stylist/status`, { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as StylistStatus;
  } catch {
    return null;
  }
}

function parseApiError(body: { message?: string | string[] }, fallback: string): string {
  if (typeof body.message === 'string') return body.message;
  if (Array.isArray(body.message)) return body.message[0] ?? fallback;
  return fallback;
}

export async function uploadStylistPhoto(
  file: File,
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const result = await uploadImage(file, 'stylist');
  if (!result.ok) return result;
  return { ok: true, url: result.url };
}

export async function createStylistJob(input: {
  productId: string;
  productSlug?: string;
  userPhotoUrl: string;
  measurements: BodyMeasurements;
}): Promise<{ ok: true; jobId: string } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${API_BASE}/stylist/jobs`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: input.productId,
        productSlug: input.productSlug,
        userPhotoUrl: input.userPhotoUrl,
        height: input.measurements.height,
        bust: input.measurements.bust,
        waist: input.measurements.waist,
        hip: input.measurements.hip,
      }),
      cache: 'no-store',
    });

    const body = (await res.json()) as { message?: string | string[]; jobId?: string };

    if (!res.ok) {
      return { ok: false, error: parseApiError(body, 'Không thể tạo job tư vấn') };
    }

    if (!body.jobId) {
      return { ok: false, error: 'Máy chủ không trả về jobId' };
    }

    return { ok: true, jobId: body.jobId };
  } catch {
    return { ok: false, error: 'Mất kết nối máy chủ. Vui lòng thử lại.' };
  }
}

export async function fetchStylistJob(
  jobId: string,
): Promise<{ ok: true; data: StylistJob } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${API_BASE}/stylist/jobs/${jobId}`, { cache: 'no-store' });
    const body = (await res.json()) as { message?: string | string[] } & Partial<StylistJob>;

    if (!res.ok) {
      return { ok: false, error: parseApiError(body, 'Không đọc được tiến độ job') };
    }

    return { ok: true, data: body as StylistJob };
  } catch {
    return { ok: false, error: 'Mất kết nối khi kiểm tra tiến độ' };
  }
}

const POLL_INTERVAL_MS = 1500;
const POLL_TIMEOUT_MS = 3 * 60 * 1000;

export async function pollStylistJob(
  jobId: string,
  onTick?: (job: StylistJob) => void,
): Promise<{ ok: true; data: SizeRecommendation } | { ok: false; error: string }> {
  const started = Date.now();

  while (Date.now() - started < POLL_TIMEOUT_MS) {
    const response = await fetchStylistJob(jobId);
    if (!response.ok) return response;

    onTick?.(response.data);

    if (response.data.status === 'completed' && response.data.result) {
      return { ok: true, data: response.data.result };
    }

    if (response.data.status === 'failed') {
      return {
        ok: false,
        error: response.data.error ?? 'AI không thể hoàn tất tư vấn',
      };
    }

    await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
  }

  return { ok: false, error: 'Hết thời gian chờ — vui lòng thử lại' };
}

export async function requestSizeRecommendation(input: {
  productId: string;
  productSlug?: string;
  measurements: BodyMeasurements;
}): Promise<{ ok: true; data: SizeRecommendation } | { ok: false; error: string }> {
  try {
    const res = await fetch(`${API_BASE}/stylist/recommend`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        productId: input.productId,
        productSlug: input.productSlug,
        height: input.measurements.height,
        bust: input.measurements.bust,
        waist: input.measurements.waist,
        hip: input.measurements.hip,
      }),
      cache: 'no-store',
    });

    const body = (await res.json()) as { message?: string | string[] } & Partial<SizeRecommendation>;

    if (!res.ok) {
      return { ok: false, error: parseApiError(body, 'Không thể tư vấn size lúc này') };
    }

    return { ok: true, data: body as SizeRecommendation };
  } catch {
    return { ok: false, error: 'Mất kết nối máy chủ. Vui lòng thử lại.' };
  }
}
