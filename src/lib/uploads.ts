import { normalizeUploadResult } from '@/lib/media-url';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') ?? 'http://localhost:8888/api';

/** Khớp giới hạn multer trên API */
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export type UploadFolder = 'products' | 'categories' | 'misc' | 'stylist';

function parseUploadError(data: unknown, status: number): string {
  if (status === 413) {
    return 'File quá lớn (HTTP 413). Thử ảnh nhỏ hơn hoặc kiểm tra giới hạn proxy.';
  }
  if (typeof data === 'object' && data && 'message' in data) {
    const message = (data as { message: unknown }).message;
    if (typeof message === 'string') return message;
    if (Array.isArray(message)) return message.join(', ');
  }
  return `Upload thất bại (HTTP ${status})`;
}

/**
 * Upload ảnh của khách (tư vấn size / try-on) qua endpoint công khai `/stylist/upload`;
 * API luôn lưu vào thư mục `stylist/` và trả `{ key, url }` giống endpoint của CMS.
 * Storefront không gọi `/admin/uploads`: route đó cần khoá quản trị và không đi qua
 * proxy công khai.
 */
export async function uploadImage(
  file: File,
  folder: UploadFolder = 'misc',
): Promise<{ ok: true; url: string; key: string } | { ok: false; error: string }> {
  if (file.size > MAX_UPLOAD_BYTES) {
    const mb = (file.size / (1024 * 1024)).toFixed(1);
    return {
      ok: false,
      error: `Ảnh quá lớn (${mb}MB). Tối đa ${MAX_UPLOAD_BYTES / (1024 * 1024)}MB.`,
    };
  }

  try {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('folder', folder);

    const res = await fetch(`${API_BASE}/stylist/upload`, {
      method: 'POST',
      body: formData,
      cache: 'no-store',
    });

    const text = await res.text();
    let data: unknown = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      /* proxy 413 HTML */
    }

    if (!res.ok) {
      return { ok: false, error: parseUploadError(data, res.status) };
    }

    const raw = data as { url?: string; key?: string };
    if (!raw?.key && !raw?.url) {
      return { ok: false, error: 'API upload không trả về key/url' };
    }

    const normalized = normalizeUploadResult({
      key: raw.key ?? '',
      url: raw.url ?? '',
    });

    if (!normalized.url) {
      return { ok: false, error: 'API upload không trả URL hợp lệ' };
    }

    return { ok: true, ...normalized };
  } catch {
    return { ok: false, error: 'Mất kết nối khi tải ảnh lên' };
  }
}
