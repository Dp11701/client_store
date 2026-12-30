'use client';

/**
 * Shown when a page cannot be built, which in practice means the catalog could not
 * be read at that moment (the API restarting, for example). Pages already in the
 * cache keep being served; this is only for one that is not there yet.
 */
export default function ErrorPage({
  unstable_retry,
}: Readonly<{
  error: Error & { digest?: string };
  unstable_retry: () => void;
}>) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center text-center px-5 py-20">
      <p className="text-eyebrow text-(--tn-fg-3) mb-4">Thiên Nga</p>
      <h1 className="font-display font-medium text-[34px] md:text-[44px] leading-[1.12] text-(--tn-fg-1)">
        Trang chưa tải được
      </h1>
      <p className="text-[15px] text-(--tn-fg-2) mt-4 max-w-md leading-relaxed">
        Kết nối tới cửa hàng đang gián đoạn trong giây lát. Bạn thử lại giúp nhé.
      </p>
      <button
        type="button"
        onClick={() => unstable_retry()}
        className="mt-8 inline-flex items-center justify-center px-6 py-3 bg-(--tn-primary) text-white text-[13px] font-medium uppercase tracking-[0.08em] hover:bg-(--tn-primary-hover) transition-colors duration-fast"
      >
        Thử lại
      </button>
    </div>
  );
}
