import Link from 'next/link';
import Button from '@/components/ui/Button';

export interface EmptyStateProps {
  eyebrow?: string;
  title: string;
  /** Second half of the title, set in italic like the rest of the site's headings */
  accent?: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
}

export default function EmptyState({
  eyebrow,
  title,
  accent,
  description,
  actionLabel = 'Tiếp tục mua sắm',
  actionHref = '/',
}: Readonly<EmptyStateProps>) {
  return (
    <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4 px-6 text-center">
      {eyebrow && (
        <p className="text-eyebrow text-[var(--tn-fg-3)]">{eyebrow}</p>
      )}
      <h1 className="font-display font-medium text-[38px] md:text-[52px] text-[var(--tn-fg-1)] leading-[1.12]">
        {title}
        {accent ? <> <em className="text-[var(--tn-fg-2)]">{accent}</em></> : null}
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
