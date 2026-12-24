import type { Metadata } from 'next';
import { Cormorant_Garamond, Italiana, Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google';
import NextTopLoader from 'nextjs-toploader';
import './globals.css';
import Header from '@/components/layout/Header';
import { fetchCategoriesForNav } from '@/lib/api';
import Footer from '@/components/layout/Footer';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import CartToast from '@/components/cart/CartToast';
import CartHydrator from '@/components/cart/CartHydrator';
import VoucherSync from '@/components/cart/VoucherSync';
import GuestAuthHydrator from '@/components/auth/GuestAuthHydrator';
import SkipToContent from '@/components/layout/SkipToContent';
import ScrollToTop from '@/components/layout/ScrollToTop';

// Display: Cormorant Garamond, roman for product names and italic for the second line
const cormorantGaramond = Cormorant_Garamond({
  subsets: ['latin', 'vietnamese'],
  weight: ['300', '400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--nf-display',
  display: 'swap',
});

// Brand wordmark: Italiana for "THIÊN NGA"
const italiana = Italiana({
  subsets: ['latin'],
  weight: ['400'],
  variable: '--nf-brand',
  display: 'swap',
});

// Body / UI: Be Vietnam Pro, drawn for Vietnamese diacritics
const beVietnamPro = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600'],
  variable: '--nf-body',
  display: 'swap',
});

// Metadata voice: counters, labels, prices, specs
const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500'],
  variable: '--nf-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Thiên Nga Store - Thời trang công sở phân khúc premium',
  description:
    'Thiên Nga Store - Thương hiệu thời trang công sở phân khúc premium dành cho phụ nữ hiện đại. Khám phá bộ sưu tập đầm, áo, vest và phụ kiện sang trọng.',
  keywords: ['Thiên Nga Store', 'thời trang công sở', 'đầm công sở', 'áo công sở', 'phụ kiện'],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const categories = await fetchCategoriesForNav();

  return (
    <html
      lang="vi"
      className={`${cormorantGaramond.variable} ${italiana.variable} ${beVietnamPro.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-screen flex flex-col bg-[var(--tn-bg-page)] text-[var(--tn-fg-1)] font-body">
        <NextTopLoader
          color="#131313"
          height={1}
          showSpinner={false}
          easing="ease"
          speed={200}
          shadow={false}
        />
        <SkipToContent />
        <CartHydrator />
        <GuestAuthHydrator />
        <VoucherSync />
        <Header categories={categories} />
        <CartToast />
        <main id="main-content" className="flex-1 pb-14 md:pb-0 outline-none overflow-x-clip max-w-full">
          {children}
        </main>
        <Footer />
        <MobileBottomNav />
        <ScrollToTop />
      </body>
    </html>
  );
}
