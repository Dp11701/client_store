import Link from 'next/link';
import { Check } from 'lucide-react';
import ClearPendingOrderOnSuccess from '@/components/checkout/ClearPendingOrderOnSuccess';

interface Props {
  searchParams: Promise<Record<string, string | undefined>>;
}

export default async function Page({ searchParams }: Props) {
  const { code } = await searchParams;
  const displayCode = code ? `TNG-${code.slice(-6)}` : 'Đang cập nhật';

  return (
    <>
      <ClearPendingOrderOnSuccess />
    <div className="min-h-[60vh] flex flex-col items-center justify-center px-4 py-20">
      <div className="w-14 h-14 rounded-full border border-[var(--tn-success)] text-[var(--tn-success)] flex items-center justify-center mb-6">
        <Check size={24} strokeWidth={1.5} aria-hidden />
      </div>

      <h1 className="font-display font-medium text-[38px] md:text-[52px] leading-[1.12] text-[var(--tn-fg-1)] mb-3 text-center">
        Thanh toán <em className="text-[var(--tn-fg-2)]">thành công</em>
      </h1>
      <p className="text-[14px] text-[var(--tn-fg-2)] font-body mb-2 max-w-sm text-center">
        Cảm ơn bạn đã tin tưởng Thiên Nga Store. Chúng tôi sẽ xử lý và giao hàng sớm nhất có thể.
      </p>
      <p className="font-mono text-[12px] text-[var(--tn-fg-3)] mb-10">
        Mã đơn: {displayCode}
      </p>

      <div className="flex gap-3">
        <Link
          href="/tai-khoan"
          className="inline-flex items-center justify-center rounded-button px-[22px] py-[13px] text-[13.5px] font-medium font-body whitespace-nowrap transition-colors active:scale-[0.98] border border-[var(--tn-fg-1)] text-[var(--tn-fg-1)] hover:bg-[var(--tn-fg-1)] hover:text-white"
        >
          Theo dõi đơn hàng
        </Link>
        <Link
          href="/"
          className="inline-flex items-center justify-center rounded-button px-[22px] py-[13px] text-[13.5px] font-medium font-body whitespace-nowrap transition-colors active:scale-[0.98] bg-[var(--tn-primary)] text-white hover:bg-[var(--tn-primary-hover)]"
        >
          Tiếp tục mua sắm
        </Link>
      </div>
    </div>
    </>
  );
}
