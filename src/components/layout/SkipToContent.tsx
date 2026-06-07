export default function SkipToContent() {
  return (
    <a
      href="#main-content"
      className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100]
                 focus:px-4 focus:py-2 focus:bg-[var(--tn-fg-1)] focus:text-white
                 focus:text-[13px] focus:font-medium focus:rounded-button"
    >
      Bỏ qua đến nội dung chính
    </a>
  );
}
