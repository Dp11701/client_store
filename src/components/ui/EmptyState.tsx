import Link from 'next/link';
import Button from '@/components/ui/Button';

export interface EmptyStateProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
}

export default function EmptyState({
  eyebrow,
  title,
  description,
  actionLabel = 'Tiếp tục mua sắm',
  actionHref = '/',
}: Readonly<EmptyStateProps>) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
      {eyebrow && (
        <p className="text-eyebrow text-[var(--tn-fg-3)]">{eyebrow}</p>
      )}
      <h1 className="font-display italic text-[32px] md:text-[40px] text-[var(--tn-fg-1)] leading-tight">
        {title}
      </h1>
      {description && (
        <p className="text-[15px] text-[var(--tn-fg-2)] max-w-md leading-relaxed">
          {description}
        </p>
      )}
      <Link href={actionHref} className="mt-2">
        <Button variant="primary" size="md">
          {actionLabel}
        </Button>
      </Link>
    </div>
  );
}
