'use client';

import { useEffect, useState } from 'react';

export default function ScrollToTop() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      // On the home page the rail owns the first stretch of scroll; stay out of its way.
      const rail = document.querySelector<HTMLElement>('.rail-scroll');
      const threshold = rail ? rail.offsetTop + rail.offsetHeight - window.innerHeight * 0.4 : 480;
      setVisible(window.scrollY > threshold);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!visible) return null;

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'auto' })}
      aria-label="Cuộn lên đầu trang"
      className="fixed bottom-20 md:bottom-8 right-4 md:right-8 z-30
                 w-11 h-11 rounded-circle
                 bg-[var(--tn-fg-1)] text-white shadow-[0_4px_20px_rgba(19,19,19,0.2)]
                 flex items-center justify-center
                 hover:bg-[var(--tn-primary-hover)] transition-all duration-fast
                 tn-fade-in"
    >
      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden>
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 15l7-7 7 7" />
      </svg>
    </button>
  );
}
