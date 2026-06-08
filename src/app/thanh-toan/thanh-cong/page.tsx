import Link from 'next/link';
import ClearPendingOrderOnSuccess from '@/components/checkout/ClearPendingOrderOnSuccess';

interface Props {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function Page({ searchParams }: Props) {
  const { code } = await searchParams;
  const displayCode = code ? `TNG-${code.slice(-6)}` : '—';

  return (
    <>
      <ClearPendingOrderOnSuccess />
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-20">
      <div className="w-16 h-16 rounded-full bg-[var(--tn-success)] flex items-center justify-center mb-6">
        <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
        </svg>
      </div>

      <h1 className="font-display italic text-[36px] md:text-[44px] text-[var(--tn-fg-1)] mb-3 text-center">
        Thanh toán thành công!
      </h1>
      <p className="text-[14px] text-[var(--tn-fg-2)] font-body mb-2 max-w-sm text-center">
        Cảm ơn bạn đã tin tưởng Thiên Nga Store. Chúng tôi sẽ xử lý và giao hàng sớm nhất có thể.
      </p>
      <p className="text-[12px] text-[var(--tn-fg-3)] font-body mb-10">
        Mã đơn: {displayCode}
      </p>

      <div className="flex gap-3">
        <Link
          href="/tai-khoan"
          className="inline-flex items-center justify-center px-5 py-2.5 border border-[var(--tn-border-strong)] text-[13px] font-medium font-body text-[var(--tn-fg-1)] hover:bg-[var(--tn-accent-soft)] transition-colors"
        >
          Theo dõi đơn hàng
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center px-5 py-2.5 bg-[var(--tn-fg-1)] text-[13px] font-medium font-body text-white hover:opacity-90 transition-opacity"
        >
          Tiếp tục mua sắm
        </Link>
      </div>
    </div>
    </>
  );
}
