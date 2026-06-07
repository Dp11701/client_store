import { Suspense } from 'react';
import QrWaitingClient from './QrWaitingClient';

export default function Page() {
  return (
    <Suspense fallback={
      <div className="min-h-[60vh] flex items-center justify-center">
        <p className="text-[15px] text-[var(--tn-fg-3)] font-body">Đang tải…</p>
      </div>
    }>
      <QrWaitingClient />
    </Suspense>
  );
}
