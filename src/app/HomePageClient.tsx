'use client';

import { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Gift, Scissors, Truck } from 'lucide-react';
import { buttonVariants } from '@/components/ui/Button';
import ProductCard from '@/components/common/ProductCard';
import CategoryCard from '@/components/common/CategoryCard';
import StudioBackdrop from '@/components/common/StudioBackdrop';
import lookbook from '@/assets/home/lookbook.jpg';
import { Countdown } from '@/components/ui/Countdown';
import type { Category, Product } from '@/types';
import { cn, formatVND } from '@/lib/utils';

/** How many pieces the "featured" grid shows: two rows on desktop, four on phones. */
const FEATURED_SIZE = 8;

/** Cards per product row on the home page. */
const ROW_SIZE = 4;

/** Tab id for "every category"; real tabs use the category slug. */
const ALL_TAB = '';

const SEARCH_HREF = {
  new: '/tim-kiem?tag=Mới+về',
  sale: '/tim-kiem?tag=Sale',
} as const;

const TRUST = [
  { icon: Truck, title: 'Giao hàng toàn quốc', desc: 'Phí vận chuyển tính khi thanh toán' },
  { icon: Scissors, title: 'Chế tác thủ công', desc: 'Mỗi thiết kế may thủ công tại Hà Nội' },
  { icon: Gift, title: 'Gói quà sang trọng', desc: 'Hộp cứng, giấy lụa và thiệp tay' },
] as const;

function newInViewAllHref(tab: string): string {
  return tab === ALL_TAB ? SEARCH_HREF.new : `/danh-muc/${tab}?new=1`;
}

function filterNewByTab(products: Product[], tab: string) {
  return tab === ALL_TAB ? products : products.filter((p) => p.categorySlug === tab);
}

/**
 * Fills a row with pieces the page has not shown yet, so the same four
 * products do not repeat section after section. Falls back to repeats only
 * when the catalogue is too small to avoid them.
 */
function pickFresh(pool: Product[], shown: ReadonlySet<string>, size = ROW_SIZE) {
  const fresh = pool.filter((p) => !shown.has(p.id));
  const repeats = pool.filter((p) => shown.has(p.id));
  return [...fresh, ...repeats].slice(0, size);
}

/**
 * Column spans for the category row from tablets up: three covers step down in
 * size, more than that sit on an even grid. Phones show plain rows of three.
 */
function categorySpan(index: number, total: number) {
  if (total === 3) return ['md:col-span-5', 'md:col-span-4', 'md:col-span-3'][index];
  if (total === 2) return 'md:col-span-6';
  if (total === 1) return 'md:col-span-6';
  return 'md:col-span-3';
}

function maxSaleDiscount(products: Product[]) {
  return products.reduce((max, p) => {
    if (!p.originalPrice || p.originalPrice <= p.price) return max;
    const pct = Math.round(((p.originalPrice - p.price) / p.originalPrice) * 100);
    return Math.max(max, pct);
  }, 0);
}

/** Pinned pieces lead the featured grid, then new arrivals, the rest follow by how well they sell. */
function pickFeatured(products: Product[]) {
  return [...products]
    .filter((p) => p.image || p.tryOnImage)
    .sort(
      (a, b) =>
        Number(b.pinned ?? false) - Number(a.pinned ?? false) ||
        Number(b.isNew) - Number(a.isNew) ||
        b.sold - a.sold
    )
    .slice(0, FEATURED_SIZE);
}

export interface HomePageClientProps {
  categories: Category[];
  /** The whole catalog, in the API's default order. The rows below are picked from it. */
  products: Product[];
}

export default function HomePageClient({
  categories,
  products,
}: Readonly<HomePageClientProps>) {
  const router = useRouter();
  const [saleExpired, setSaleExpired] = useState(false);
  const [activeTab, setActiveTab] = useState<string>(ALL_TAB);

  const allProducts = products;
  const newProducts = useMemo(() => allProducts.filter((p) => p.isNew), [allProducts]);
  const saleProducts = useMemo(() => allProducts.filter((p) => p.isSale), [allProducts]);

  // The countdown runs to the first sale that ends.
  const flashEndsAt = useMemo(() => {
    const ends = saleProducts
      .map((p) => (p.saleEndsAt ? new Date(p.saleEndsAt).getTime() : NaN))
      .filter((t) => Number.isFinite(t));
    return ends.length > 0 ? new Date(Math.min(...ends)) : null;
  }, [saleProducts]);
  const showFlashCountdown = !saleExpired && flashEndsAt !== null;

  // The page is served from cache and prices come from the server only (never from
  // the visitor's clock). When the countdown ends, the countdown goes away and, a
  // moment later, the page is fetched again: by then the API has told the storefront
  // to rebuild with list prices.
  const handleSaleExpire = useCallback(() => {
    setSaleExpired(true);
    window.setTimeout(() => router.refresh(), 2500);
  }, [router]);

  const featured = useMemo(() => pickFeatured(allProducts), [allProducts]);

  // Two pieces beside the cover photo on wide screens: ones the featured grid
  // does not already show, unless the catalogue is too small for that.
  const coverPicks = useMemo(() => {
    const inGrid = new Set(featured.map((p) => p.id));
    const rest = allProducts.filter((p) => p.image && !inGrid.has(p.id));
    return (rest.length >= 2 ? rest : featured).slice(0, 2);
  }, [allProducts, featured]);

  // Each row below avoids what the rows above it already show.
  const flashSalePreview = useMemo(
    () => pickFresh(saleProducts, new Set(featured.map((p) => p.id))),
    [saleProducts, featured]
  );
  const newInAll = useMemo(
    () => pickFresh(newProducts, new Set([...featured, ...flashSalePreview].map((p) => p.id))),
    [newProducts, featured, flashSalePreview]
  );
  // A category tab shows that category as is.
  const newInProducts = useMemo(
    () =>
      activeTab === ALL_TAB
        ? newInAll
        : filterNewByTab(newProducts, activeTab).slice(0, ROW_SIZE),
    [newProducts, newInAll, activeTab]
  );

  // Only categories that actually have new pieces get a tab.
  const newInTabs = useMemo(
    () => [
      { id: ALL_TAB, label: 'Tất cả' },
      ...categories
        .filter((c) => newProducts.some((p) => p.categorySlug === c.slug))
        .map((c) => ({ id: c.slug, label: c.name })),
    ],
    [categories, newProducts]
  );

  // Per category: how many pieces it holds, and a product photo to stand in for a missing cover.
  const categoryMeta = useMemo(() => {
    const meta = new Map<string, { count: number; cover?: string }>();
    for (const p of allProducts) {
      if (!p.categorySlug) continue;
      const entry = meta.get(p.categorySlug) ?? { count: 0 };
      entry.count += 1;
      entry.cover ??= p.image || undefined;
      meta.set(p.categorySlug, entry);
    }
    return meta;
  }, [allProducts]);
  const saleDiscountPct = maxSaleDiscount(saleProducts);
  const newInViewAllLink = newInViewAllHref(activeTab);
  const catalogEmpty = categories.length === 0 && allProducts.length === 0;

  return (
    <div className="max-w-full">
      {/* A hint for developers only; visitors never see setup instructions. */}
      {catalogEmpty && process.env.NODE_ENV !== 'production' ? (
        <div className="mx-5 md:mx-10 mt-4 px-4 py-3 text-sm border border-(--tn-border-strong) bg-(--tn-bg-surface) text-(--tn-fg-1) rounded-button">
          Chưa có sản phẩm. Chạy `pnpm dev:api` (port 8888) rồi `pnpm seed:api`, hoặc seed từ CMS.
        </div>
      ) : null}

      {/* 1. Cover: a still photo, the headline and the way in. Two pieces stand beside it on wide screens. Nothing here moves. */}
      <section className="home-hero">
        <StudioBackdrop className="hidden md:block" />
        <div className="relative max-w-[1400px] mx-auto grid grid-cols-1 md:grid-cols-12 md:gap-x-6 md:items-center md:px-10 md:pt-12 md:pb-20">
          <div className="md:col-span-6 md:col-start-7 md:row-start-1 lg:grid lg:grid-cols-6 lg:gap-x-5">
            <div className="relative w-full aspect-[5/6] max-h-[46svh] md:max-h-none md:aspect-[3/4] lg:aspect-auto lg:col-span-4 overflow-hidden bg-(--tn-accent-soft) md:shadow-[0_24px_60px_-28px_rgba(60,56,48,0.45)]">
              <Image
                src={lookbook}
                alt="Người mẫu mặc set áo khoác lửng và chân váy xếp ly màu kem"
                fill
                loading="eager"
                fetchPriority="high"
                sizes="(max-width: 767px) 100vw, (max-width: 1023px) 46vw, 30vw"
                className="object-cover object-[50%_26%] md:object-[50%_32%]"
              />
            </div>
            {coverPicks.length > 0 ? (
              <div className="hidden lg:flex lg:col-span-2 flex-col gap-6 lg:pt-10">
                {coverPicks.map((p) => (
                  <Link key={p.id} href={`/san-pham/${p.slug}`} className="group block">
                    <div className="relative aspect-[4/5] overflow-hidden bg-(--tn-accent-soft) shadow-[0_18px_44px_-24px_rgba(60,56,48,0.45)]">
                      <Image
                        src={p.image}
                        alt=""
                        fill
                        sizes="(max-width: 1023px) 1px, 15vw"
                        className="object-cover transition-transform duration-slow ease-smooth group-hover:scale-[1.04]"
                      />
                    </div>
                    <p className="mt-2.5 text-[13px] leading-[1.35] text-(--tn-fg-1) line-clamp-1">{p.title}</p>
                    <p className="mt-0.5 font-mono text-[12px] text-(--tn-fg-2)">{formatVND(p.price)}</p>
                  </Link>
                ))}
              </div>
            ) : null}
          </div>
          <div className="px-5 pt-6 pb-9 md:p-0 md:col-span-6 md:col-start-1 md:row-start-1">
            <h1 className="font-display font-medium text-[34px] md:text-[44px] lg:text-[52px] xl:text-[64px] leading-[1.1] text-(--tn-fg-1) pb-1">
              <span className="md:whitespace-nowrap">Mặc đẹp mỗi ngày,</span>{' '}
              <em className="block text-(--tn-fg-2)">không cần cầu kỳ.</em>
            </h1>
            <p className="mt-4 md:mt-6 text-[15px] md:text-[16px] leading-[1.7] text-(--tn-fg-2) max-w-[42ch]">
              Những bộ đồ dễ phối, dễ mặc, lên dáng gọn gàng cho ngày đi làm lẫn cuối tuần.
            </p>
            <div className="mt-6 md:mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Link href="/tim-kiem" className={buttonVariants({ variant: 'primary', size: 'md' })}>
                Mua ngay
              </Link>
              {newProducts.length > 0 ? (
                <Link
                  href={SEARCH_HREF.new}
                  className="text-[13.5px] text-(--tn-fg-1) border-b border-(--tn-fg-1) pb-0.5 transition-colors duration-fast hover:text-(--tn-fg-2) hover:border-(--tn-fg-2)"
                >
                  Hàng mới về
                </Link>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      {/* 2. Categories */}
      {categories.length > 0 ? (
        <section className="px-5 md:px-10 py-10 md:py-20">
          <div className="max-w-[1400px] mx-auto">
            <div className="flex items-end justify-between gap-6 mb-6 md:mb-10">
              <h2 className="font-display font-medium text-[28px] md:text-[44px] leading-[1.12] text-(--tn-fg-1)">
                Theo <em className="text-(--tn-fg-2)">danh mục</em>
              </h2>
              <Link
                href="/danh-muc"
                className="shrink-0 text-[13px] text-(--tn-fg-1) border-b border-(--tn-fg-1) pb-0.5 mb-1.5 md:mb-2 transition-colors duration-fast hover:text-(--tn-fg-2) hover:border-(--tn-fg-2)"
              >
                Xem tất cả
              </Link>
            </div>
            <div className="grid grid-cols-3 md:grid-cols-12 md:items-end gap-x-3 gap-y-6 md:gap-x-6">
              {categories.map((cat, i) => (
                <CategoryCard
                  key={cat.id}
                  category={cat}
                  compact
                  className={categorySpan(i, categories.length)}
                  count={categoryMeta.get(cat.slug)?.count}
                  fallbackImage={categoryMeta.get(cat.slug)?.cover}
                />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 3. Featured */}
      <section className="tn-paper border-t border-(--tn-border) bg-(--tn-bg-surface) px-5 md:px-10 py-12 md:py-20">
        <div className="max-w-[1400px] mx-auto">
          <h2 className="font-display font-medium text-[28px] md:text-[44px] leading-[1.12] text-(--tn-fg-1) mb-8 md:mb-10">
            Thiết kế <em className="text-(--tn-fg-2)">nổi bật</em>
          </h2>
          {featured.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
              {featured.map((p) => (
                <ProductCard key={p.id} product={p} sharedTransition={false} />
              ))}
            </div>
          ) : (
            <p className="text-[15px] text-(--tn-fg-3) py-12">Chưa có sản phẩm.</p>
          )}
        </div>
      </section>

      {/* 4. Flash sale */}
      {flashSalePreview.length > 0 ? (
        <section className="border-t border-(--tn-border) px-5 md:px-10 py-12 md:py-20">
          <div className="max-w-[1400px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 md:mb-10">
              <div>
                <p className="text-eyebrow text-(--tn-fg-3) mb-3">Flash sale hôm nay</p>
                <h2 className="font-display font-medium text-[28px] md:text-[44px] leading-[1.12] text-(--tn-fg-1)">
                  {saleDiscountPct > 0 ? <>Giảm đến {saleDiscountPct}%</> : <>Ưu đãi có hạn</>}{' '}
                  <em className="text-(--tn-fg-2)">cho {saleProducts.length} thiết kế</em>
                </h2>
              </div>
              <div className="flex items-center gap-6 md:gap-8 flex-wrap text-(--tn-fg-1)">
                {showFlashCountdown && flashEndsAt ? (
                  <Countdown endDate={flashEndsAt} onExpire={handleSaleExpire} />
                ) : null}
                <Link
                  href={SEARCH_HREF.sale}
                  className={buttonVariants({ variant: 'outline', size: 'md' })}
                >
                  Xem hàng sale
                </Link>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
              {flashSalePreview.map((p) => (
                <ProductCard key={p.id} product={p} sharedTransition={false} />
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 5. New in */}
      {newProducts.length > 0 ? (
        <section className="tn-paper border-t border-(--tn-border) bg-(--tn-bg-surface) px-5 md:px-10 py-12 md:py-20">
          <div className="max-w-[1400px] mx-auto">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 md:mb-10">
              <h2 className="font-display font-medium text-[28px] md:text-[44px] leading-[1.12] text-(--tn-fg-1)">
                Hàng <em className="text-(--tn-fg-2)">mới về</em>
              </h2>
              {newInTabs.length > 2 ? (
                <div className="flex gap-2 flex-wrap" role="tablist" aria-label="Lọc hàng mới">
                  {newInTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={activeTab === tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={cn(
                        'px-4 py-2 text-[12.5px] border rounded-pill transition-colors duration-fast active:scale-[0.97]',
                        activeTab === tab.id
                          ? 'bg-(--tn-fg-1) text-(--tn-bg-surface) border-(--tn-fg-1)'
                          : 'border-(--tn-border-strong) text-(--tn-fg-2) hover:border-(--tn-fg-1) hover:text-(--tn-fg-1)'
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            {newInProducts.length > 0 ? (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-10 md:gap-x-6">
                {newInProducts.map((p) => (
                  <ProductCard key={p.id} product={p} sharedTransition={false} />
                ))}
              </div>
            ) : (
              <p className="text-[15px] text-(--tn-fg-3) py-12">
                Chưa có sản phẩm mới trong danh mục này. Hãy thử tab khác hoặc xem toàn bộ danh mục.
              </p>
            )}
            <div className="mt-10">
              <Link href={newInViewAllLink} className={buttonVariants({ variant: 'outline', size: 'md' })}>
                Xem tất cả hàng mới
              </Link>
            </div>
          </div>
        </section>
      ) : null}

      {/* 6. Trust */}
      <section className="border-t border-(--tn-border) px-5 md:px-10 py-12 md:py-16">
        <div className="max-w-[1400px] mx-auto grid grid-cols-1 sm:grid-cols-3 gap-x-6 gap-y-10">
          {TRUST.map(({ icon: Icon, title, desc }) => (
            <div key={title}>
              <Icon className="w-5 h-5 text-(--tn-fg-1) mb-4" strokeWidth={1.25} aria-hidden />
              <h3 className="text-[14px] font-medium text-(--tn-fg-1) mb-1.5">{title}</h3>
              <p className="text-[13px] text-(--tn-fg-3) leading-relaxed max-w-[26ch]">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
