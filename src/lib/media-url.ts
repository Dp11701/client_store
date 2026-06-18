/** CDN công khai — khớp CloudFront + `S3_PUBLIC_BASE_URL` trên API */
const DEFAULT_CDN = 'https://d3vtqt24fe9cqo.cloudfront.net';

export function getMediaBaseUrl(): string {
  const base = process.env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, '') ?? DEFAULT_CDN;
  return base;
}

/** URL hiển thị / lưu DB: `{CDN}/{key}` với key dạng `store/products/...` */
export function mediaUrlFromKey(key: string): string {
  const path = key.replace(/^\//, '');
  return `${getMediaBaseUrl()}/${path}`;
}

/** Đổi URL S3 cũ hoặc key thô → URL CloudFront */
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
    /* giữ nguyên URL ngoài S3/store */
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
