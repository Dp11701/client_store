'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { buttonVariants } from '@/components/ui/Button';
import ProductCard from '@/components/common/ProductCard';
import { Countdown } from '@/components/ui/Countdown';
import type { Category, Product } from '@/types';
import { cn } from '@/lib/utils';

const FLASH_SALE_END = new Date(Date.now() + 8 * 3_600_000);

const HERO_SLIDES = [
  {
    image:
      'https://images.unsplash.com/photo-1567401893414-76b7b1e5a7a5?w=1920&h=1080&fit=crop&q=80',
    eyebrow: 'BỘ SƯU TẬP MÙA XUÂN 2024',
    title: 'Quý cô của những buổi sớm mai',
    subtitle: 'Thời trang công sở thanh lịch dành cho người phụ nữ hiện đại.',
  },
  {
    image:
      'https://images.unsplash.com/photo-1509631179647-0177331693ae?w=1920&h=1080&fit=crop&q=80',
    eyebrow: 'LOOKBOOK · TẬP 12',
    title: 'Tinh tế như những buổi chiều Paris',
    subtitle: 'Chế tác thủ công tại Hà Nội, tinh thần của Sài Gòn.',
  },
  {
    image:
      'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=1920&h=1080&fit=crop&q=80',
    eyebrow: 'BỘ SƯU TẬP VÀ HÈ',
    title: 'Nhẹ nhàng như gió, sang trọng như lụa',
    subtitle: 'Khám phá bộ sưu tập lụa tơ tằm thu này.',
  },
  {
    image:
      'https://images.unsplash.com/photo-1611601322175-ef8ec8c85f01?w=1920&h=1080&fit=crop&q=80',
    eyebrow: 'MỚI VỀ · THÁNG 5',
    title: 'Vẻ đẹp bắt đầu từ sự lựa chọn',
    subtitle: 'Những thiết kế mới nhất dành riêng cho bạn.',
  },
] as const;

const NEW_IN_TABS = ['Tất cả', 'Áo', 'Đầm', 'Vest', 'Phụ kiện'] as const;
type NewInTab = (typeof NEW_IN_TABS)[number];

const TAB_CATEGORY_SLUG: Record<NewInTab, string> = {
  'Tất cả': 'dam-cong-so',
  'Áo': 'ao-cong-so',
  'Đầm': 'dam-cong-so',
  Vest: 'vest',
  'Phụ kiện': 'phu-kien',
};

function filterNewByTab(products: Product[], tab: NewInTab) {
  if (tab === 'Tất cả') return products;
  const kw: Record<string, string> = {
    'Áo': 'Áo',
    'Đầm': 'Đầm',
    Vest: 'Vest',
    'Phụ kiện': 'Phụ',
  };
  const keyword = kw[tab] ?? '';
  return products.filter((p) => p.title.includes(keyword) || p.collection.includes(keyword));
}

function maxSaleDiscount(products: Product[]) {
  return products.reduce((max, p) => {
    if (!p.originalPrice || p.originalPrice <= p.price) return max;
    const pct = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
    return Math.max(max, pct);
  }, 0);
}

export interface HomePageClientProps {
  categories: Category[];
  newProducts: Product[];
  saleProducts: Product[];
  allProducts: Product[];
  apiReachable: boolean;
}

export default function HomePageClient({
  categories,
  newProducts,
  saleProducts,
  allProducts,
  apiReachable,
}: Readonly<HomePageClientProps>) {
  const [slide, setSlide] = useState(0);
  const [activeTab, setActiveTab] = useState<NewInTab>('Tất cả');

  useEffect(() => {
    HERO_SLIDES.forEach((s) => {
      const img = new window.Image();
      img.src = s.image;
    });
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setSlide((s) => (s + 1) % HERO_SLIDES.length);
    }, 6_000);
    return () => clearInterval(id);
  }, []);

  const newInProducts = useMemo(
    () => filterNewByTab(newProducts, activeTab).slice(0, 4),
    [newProducts, activeTab]
  );

  const bestsellers = useMemo(
    () => [...allProducts].sort((a, b) => b.sold - a.sold).slice(0, 4),
    [allProducts]
  );

  const flashSalePreview = useMemo(() => saleProducts.slice(0, 4), [saleProducts]);
  const saleDiscountPct = maxSaleDiscount(saleProducts);
  const newInCategoryHref = `/danh-muc/${TAB_CATEGORY_SLUG[activeTab]}`;
  const catalogEmpty = categories.length === 0 && allProducts.length === 0;

  return (
    <div className="bg-[var(--tn-bg-page)] overflow-x-clip max-w-full">
      {!apiReachable || catalogEmpty ? (
        <div className="mx-6 md:mx-12 mt-4 px-4 py-3 text-sm border border-amber-200 bg-amber-50 text-amber-900 rounded-sm">
          {!apiReachable
            ? 'Không kết nối API. Chạy `pnpm dev:api` (port 8888) rồi `pnpm seed:api`.'
            : 'API đã kết nối nhưng chưa có sản phẩm. Chạy seed từ CMS hoặc `pnpm seed:api`.'}
        </div>
      ) : null}

      {/* 1. Hero */}
      <section
        className="relative isolate h-[480px] md:h-[720px] overflow-hidden overflow-x-clip bg-[var(--tn-fg-1)] touch-pan-y"
        aria-roledescription="carousel"
        aria-label="Bộ sưu tập nổi bật"
      >
        <div
          className="absolute inset-0 flex h-full transition-transform duration-700 ease-in-out"
          style={{
            width: `${HERO_SLIDES.length * 100}%`,
            transform: `translateX(-${(slide * 100) / HERO_SLIDES.length}%)`,
          }}
        >
          {HERO_SLIDES.map((s, i) => (
            <div
              key={s.eyebrow}
              className="relative h-full shrink-0 bg-cover bg-center bg-no-repeat"
              style={{
                width: `${100 / HERO_SLIDES.length}%`,
                backgroundImage: `url("${s.image}")`,
              }}
              role="img"
              aria-label={s.title}
              aria-hidden={i !== slide}
            >
              <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent" />
            </div>
          ))}
        </div>

        <div
          className="relative z-10 h-full flex flex-col justify-center px-6 md:px-12 max-w-[700px] pointer-events-none [&_a]:pointer-events-auto [&_button]:pointer-events-auto"
          aria-live="polite"
        >
          <p className="text-eyebrow text-[var(--tn-accent)] mb-4 md:mb-6">
            {HERO_SLIDES[slide].eyebrow}
          </p>
          <h1 className="font-display italic text-[44px] md:text-[88px] text-white leading-[1.05] tracking-[-0.01em] mb-4 md:mb-6">
            {HERO_SLIDES[slide].title}
          </h1>
          <p className="text-[16px] md:text-[18px] text-white/80 mb-8 md:mb-10 max-w-[480px] leading-relaxed">
            {HERO_SLIDES[slide].subtitle}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/danh-muc/dam-cong-so"
              className={buttonVariants({ variant: 'primary', size: 'lg' })}
            >
              Khám phá ngay
            </Link>
            <Link
              href="#lookbook"
              className={cn(
                buttonVariants({ variant: 'outline', size: 'lg' }),
                '!text-white !border-white hover:!bg-white hover:!text-[var(--tn-fg-1)]'
              )}
            >
              Xem lookbook
            </Link>
          </div>
        </div>

        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2 z-20">
          {HERO_SLIDES.map((s, i) => (
            <button
              key={s.eyebrow}
              type="button"
              onClick={() => setSlide(i)}
              aria-label={`Slide ${i + 1} / ${HERO_SLIDES.length}`}
              aria-current={i === slide ? 'true' : undefined}
              className={cn(
                'h-[3px] rounded-pill transition-all duration-300',
                i === slide ? 'w-8 bg-[var(--tn-accent)]' : 'w-3 bg-white/40 hover:bg-white/70'
              )}
            />
          ))}
        </div>
      </section>

      {/* 2. Flash Sale */}
      <section className="bg-[var(--tn-fg-1)] text-white px-6 md:px-12 py-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 max-w-[1440px] mx-auto">
          <div>
            <p className="text-eyebrow text-[var(--tn-accent)] mb-2 flex items-center gap-2">
              <span className="text-[14px]" aria-hidden>{'🔥'}</span>
              Flash Sale · Hôm nay
            </p>
            <p className="font-display italic text-[24px] text-white leading-snug">
              {saleDiscountPct > 0 ? (
                <>
                  Giảm đến <strong className="not-italic font-semibold">{saleDiscountPct}%</strong>
                </>
              ) : (
                <>Ưu đãi có hạn</>
              )}
              {' · '}
              <strong className="not-italic font-semibold">{saleProducts.length}</strong> thiết kế
              chọn lọc
            </p>
          </div>
          <div className="flex items-center gap-8 flex-wrap">
            <Countdown endDate={FLASH_SALE_END} />
            <Link
              href="/danh-muc/dam-cong-so?sale=1"
              className={cn(
                buttonVariants({ variant: 'primary', size: 'md' }),
                '!bg-[var(--tn-accent)] !text-[var(--tn-fg-1)] hover:!opacity-90'
              )}
            >
              Mua ngay
            </Link>
          </div>
        </div>
      </section>

      {flashSalePreview.length > 0 ? (
        <section className="px-6 md:px-12 py-10 max-w-[1440px] mx-auto">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {flashSalePreview.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      ) : null}

      {/* 3. Categories */}
      <section className="px-6 md:px-12 py-16 md:py-20 max-w-[1440px] mx-auto">
        <p className="text-eyebrow text-[var(--tn-fg-2)] mb-3">DANH MỤC</p>
        <h2 className="font-display italic text-[40px] text-[var(--tn-fg-1)] mb-10">
          Khám phá bộ sưu tập
        </h2>
        {categories.length === 0 ? (
          <p className="text-center text-[var(--tn-fg-3)] py-8">Chưa có danh mục từ API.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/danh-muc/${cat.slug}`}
                aria-label={cat.name}
                className="group flex aspect-[3/4] items-center justify-center border border-[var(--tn-border)]
                           bg-[var(--tn-accent-soft)] px-4 transition-colors duration-fast
                           hover:border-[var(--tn-fg-1)] hover:bg-[var(--tn-bg-surface)]"
              >
                <h3 className="font-display italic text-[22px] text-[var(--tn-fg-1)] leading-tight text-center">
                  {cat.name}
                </h3>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* 4. New In */}
      <section className="px-6 md:px-12 py-16 md:py-20 max-w-[1440px] mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <p className="text-eyebrow text-[var(--tn-primary)] mb-2">MỚI VỀ</p>
            <h2 className="font-display italic text-[40px] text-[var(--tn-fg-1)]">Hàng mới</h2>
          </div>
          <div className="flex gap-2 flex-wrap" role="tablist" aria-label="Lọc hàng mới">
            {NEW_IN_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={activeTab === tab}
                onClick={() => setActiveTab(tab)}
                className={cn(
                  'px-4 py-2 text-[13px] border rounded-button transition-colors duration-fast',
                  activeTab === tab
                    ? 'bg-[var(--tn-fg-1)] text-white border-[var(--tn-fg-1)]'
                    : 'border-[var(--tn-border)] text-[var(--tn-fg-2)] hover:border-[var(--tn-fg-1)] hover:text-[var(--tn-fg-1)]'
                )}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>
        {newInProducts.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {newInProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <p className="text-center text-[15px] text-[var(--tn-fg-3)] py-12">
            Chưa có sản phẩm mới trong danh mục này. Hãy thử tab khác hoặc xem toàn bộ danh mục.
          </p>
        )}
        <div className="text-center mt-10">
          <Link
            href={newInCategoryHref}
            className={buttonVariants({ variant: 'outline', size: 'md' })}
          >
            Xem tất cả hàng mới
          </Link>
        </div>
      </section>

      {/* 5. Editorial */}
      <section
        id="lookbook"
        className="px-6 md:px-12 py-16 md:py-20 max-w-[1440px] mx-auto scroll-mt-20 md:scroll-mt-24"
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 md:gap-16 items-center">
          <div>
            <p className="text-eyebrow text-[var(--tn-primary)] mb-4">LOOKBOOK · TẬP 12</p>
            <h2 className="font-display italic text-[40px] text-[var(--tn-fg-1)] leading-tight mb-6">
              Sài Gòn lúc bình minh
            </h2>
            <p className="text-[18px] text-[var(--tn-fg-2)] leading-relaxed mb-8">
              Hành trình khám phá phong cách công sở hiện đại qua lời kể của các nữ chuyên viên
              tài năng từ thủ đô. Sang trọng — tinh tế — ấm áp.
            </p>
            <p className="text-[13px] text-[var(--tn-fg-3)] italic">Video lookbook sắp ra mắt.</p>
          </div>
          <div className="relative aspect-[3/4] bg-[var(--tn-accent-soft)] overflow-hidden">
            <Image
              src="https://images.unsplash.com/photo-1509631179647-0177331693ae?w=600&h=800&fit=crop&q=80"
              alt="Lookbook Thiên Nga Tập 12 — Sài Gòn lúc bình minh"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* 6. Bestsellers */}
      <section className="px-6 md:px-12 py-16 md:py-20 max-w-[1440px] mx-auto">
        <div className="mb-10">
          <p className="text-eyebrow text-[var(--tn-primary)] mb-2">BÁN CHẠY NHẤT</p>
          <h2 className="font-display italic text-[40px] text-[var(--tn-fg-1)]">
            Được yêu thích nhất
          </h2>
        </div>
        {bestsellers.length > 0 ? (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            {bestsellers.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        ) : (
          <p className="text-center text-[15px] text-[var(--tn-fg-3)] py-12">Chưa có sản phẩm.</p>
        )}
      </section>

      {/* 7. Press */}
      <section className="bg-[var(--tn-fg-1)] text-white px-8 md:px-16 py-20 md:py-28">
        <div className="max-w-3xl mx-auto text-center">
          <div className="text-[var(--tn-accent)] text-4xl mb-8" aria-hidden>
            ✦
          </div>
          <blockquote className="font-display italic text-[28px] md:text-[36px] text-white leading-[1.3] mb-8">
            &ldquo;Thiên Nga đã định nghĩa lại trang phục công sở cho phụ nữ Việt Nam — với sự
            tinh tế của Paris và tinh thần của Sài Gòn.&rdquo;
          </blockquote>
          <p className="text-[13px] text-white/60 mb-10 uppercase tracking-[0.18em]">
            — ELLE Việt Nam
          </p>
          <div className="flex items-center justify-center gap-8 md:gap-12 opacity-35 flex-wrap">
            {['ELLE', 'VOGUE', 'BAZAAR', 'FORBES'].map((logo) => (
              <span key={logo} className="text-[12px] font-semibold tracking-[0.22em] uppercase">
                {logo}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* 8. Trust */}
      <section className="px-6 md:px-12 py-16 md:py-20 max-w-[1440px] mx-auto">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-8 md:gap-12">
          {[
            { icon: '🚚', title: 'Giao hàng toàn quốc', desc: 'Miễn phí cho đơn từ 1.500.000đ' },
            { icon: '↩', title: 'Đổi trả 14 ngày', desc: 'Không hài lòng? Hoàn toàn miễn phí' },
            { icon: '✂', title: 'Chế tác thủ công', desc: 'Mỗi thiết kế may thủ công tại Hà Nội' },
            { icon: '🎁', title: 'Gói quà sang trọng', desc: 'Hộp cứng + giấy lụa + thiệp tay' },
          ].map(({ icon, title, desc }) => (
            <div key={title} className="text-center">
              <div className="text-[40px] mb-4 leading-none" aria-hidden>
                {icon}
              </div>
              <h3 className="text-[13px] font-semibold text-[var(--tn-fg-1)] mb-2 uppercase tracking-[0.08em]">
                {title}
              </h3>
              <p className="text-[13px] text-[var(--tn-fg-3)] leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
