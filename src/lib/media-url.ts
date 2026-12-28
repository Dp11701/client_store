/** Kho ảnh công khai — khớp `MEDIA_PUBLIC_BASE_URL` trên API (mặc định: API dev tự phục vụ /media) */
const DEFAULT_CDN = 'http://localhost:8888/media';

export function getMediaBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, '') ?? DEFAULT_CDN;
  return base;
}

/** URL hiển thị / lưu DB: `{kho ảnh}/{key}` với key dạng `store/products/...` */
export function mediaUrlFromKey(key: string): string {
  const path = key.replace(/^\//, '');
  return `${getMediaBaseUrl()}/${path}`;
}

/** Đổi URL kho ảnh cũ (S3/CloudFront) hoặc key thô → URL kho ảnh hiện tại */
export function normalizeMediaUrl(urlOrKey: string): string {
  const trimmed = urlOrKey.trim();
  if (!trimmed) return '';

  if (!trimmed.startsWith('http')) {
    return mediaUrlFromKey(trimmed);
  }

  try {
    const { pathname } = new URL(trimmed);
    const key = pathname.replace(/^\//, '');
    if (key.startsWith('store/')) {
      return mediaUrlFromKey(key);
    }
  } catch {
    /* giữ nguyên URL ngoài kho ảnh */
  }

  return trimmed;
}

export function normalizeUploadResult(result: { url: string; key: string }): {
  url: string;
  key: string;
} {
  const key = result.key?.trim() ?? '';
  if (key) {
    return { key, url: mediaUrlFromKey(key) };
  }
  const url = normalizeMediaUrl(result.url ?? '');
  return { key: '', url };
}
